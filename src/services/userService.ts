import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  runTransaction,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { UserProfile } from '../types';
import { OperationType, buildFirestoreError } from './firestoreErrors';

const VISIT_SESSION_PREFIX = 'hotel_menu_visit_recorded_';
const recordedSessionUids = new Set<string>();

function toEpochMs(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value instanceof Timestamp) return value.toMillis();
  return Date.now();
}

export function subscribeToAuthState(
  callback: (user: User | null) => void
): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export function subscribeToUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data();
      onData({
        uid: snapshot.id,
        displayName: typeof data.displayName === 'string' ? data.displayName : '',
        email: typeof data.email === 'string' ? data.email : '',
        createdAt: toEpochMs(data.createdAt),
        lastVisitAt: toEpochMs(data.lastVisitAt),
        visitCount: typeof data.visitCount === 'number' ? data.visitCount : 0,
        isRegular: Boolean(data.isRegular),
      });
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.GET, path));
    }
  );
}

export function subscribeToIsAdmin(
  uid: string,
  onData: (isAdmin: boolean) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `admins/${uid}`;
  return onSnapshot(
    doc(db, 'admins', uid),
    (snapshot) => {
      onData(snapshot.exists());
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.GET, path));
    }
  );
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function signUpWithEmail(
  displayName: string,
  email: string,
  password: string
): Promise<User> {
  const credential = await createUserWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );
  const trimmedName = displayName.trim().slice(0, 120);
  if (trimmedName) {
    await updateProfile(credential.user, { displayName: trimmedName });
  }
  return credential.user;
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function sendAdminPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

function hasRecordedVisitThisSession(uid: string): boolean {
  if (recordedSessionUids.has(uid)) return true;
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(`${VISIT_SESSION_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

function markVisitRecordedThisSession(uid: string): void {
  recordedSessionUids.add(uid);
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`${VISIT_SESSION_PREFIX}${uid}`, '1');
  } catch {
    // Ignore storage restriction
  }
}

/**
 * Increments `users/{uid}` visitCount (+1 at most once per browser session),
 * updates `lastVisitAt`, and promotes `isRegular = true` when
 * `visitCount >= regularVisitThreshold`. Never throws so guest flow stays resilient.
 */
export async function recordUserVisit(
  user: User,
  regularVisitThreshold: number
): Promise<void> {
  const uid = user.uid;
  if (!uid || hasRecordedVisitThisSession(uid)) {
    return;
  }

  markVisitRecordedThisSession(uid);
  const threshold = Math.max(1, regularVisitThreshold || 3);
  const userRef = doc(db, 'users', uid);
  const now = Date.now();
  const fallbackName =
    (user.displayName?.trim() || user.email?.split('@')[0] || 'Guest').slice(0, 120) ||
    'Guest';
  const email = (user.email ?? '').trim().slice(0, 254);

  try {
    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(userRef);
      if (!snap.exists()) {
        transaction.set(userRef, {
          displayName: fallbackName,
          email,
          createdAt: now,
          lastVisitAt: now,
          visitCount: 1,
          isRegular: 1 >= threshold,
        });
        return;
      }

      const data = snap.data();
      const prevCount = typeof data.visitCount === 'number' ? data.visitCount : 0;
      const nextCount = prevCount + 1;
      const isRegular = Boolean(data.isRegular) || nextCount >= threshold;
      const existingName =
        typeof data.displayName === 'string' && data.displayName.trim().length > 0
          ? data.displayName.trim().slice(0, 120)
          : fallbackName;

      transaction.update(userRef, {
        displayName: existingName || fallbackName,
        lastVisitAt: now,
        visitCount: nextCount,
        isRegular,
      });
    });
  } catch (error) {
    // Allow retry next time only if needed, or keep guest UX unblocked
    buildFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

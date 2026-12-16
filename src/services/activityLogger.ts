import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  writeBatch,
  type Unsubscribe,
  type WriteBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type {
  ActivityAction,
  ActivityEntityType,
  ActivityLogEntry,
} from '../types';
import {
  OperationType,
  buildFirestoreError,
  handleFirestoreError,
} from './firestoreErrors';

export interface ActivityLogInput {
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string;
  summary: string;
}

function toEpochMs(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value instanceof Timestamp) return value.toMillis();
  return Date.now();
}

/**
 * Prevents silent stale queued writes when the admin device is offline.
 */
export function assertAdminOnline(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'You are offline. Reconnect to the internet before saving or deleting changes.'
    );
  }
}

export function buildActivityPayload(input: ActivityLogInput): Omit<ActivityLogEntry, 'id'> | null {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;

  return {
    actorUid: currentUser.uid,
    actorEmail: (currentUser.email ?? currentUser.uid).slice(0, 254),
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId.slice(0, 128) || 'unknown',
    summary: input.summary.trim().slice(0, 500) || `${input.action} ${input.entityType}`,
    createdAt: Date.now(),
  };
}

export function appendActivityToBatch(
  batch: WriteBatch,
  input: ActivityLogInput
): string | null {
  const payload = buildActivityPayload(input);
  if (!payload) return null;

  const logRef = doc(collection(db, 'activityLog'));
  batch.set(logRef, payload);
  return logRef.id;
}

export async function logActivity(input: ActivityLogInput): Promise<void> {
  assertAdminOnline();
  const payload = buildActivityPayload(input);
  if (!payload) return;

  const logRef = doc(collection(db, 'activityLog'));
  try {
    await setDoc(logRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `activityLog/${logRef.id}`);
  }
}

/**
 * Shared transactional/batched save helper for admin mutations.
 * Verifies connectivity, applies caller mutations + activity log atomically.
 */
export async function adminBatchSave(
  applyMutations: (batch: WriteBatch) => void,
  activity?: ActivityLogInput,
  pathHint = 'admin'
): Promise<void> {
  assertAdminOnline();
  const batch = writeBatch(db);
  applyMutations(batch);
  if (activity) {
    appendActivityToBatch(batch, activity);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, pathHint);
  }
}

/**
 * Shared atomic delete helper for admin mutations with activity logging.
 */
export async function adminBatchDelete(
  applyDeletes: (batch: WriteBatch) => void,
  activity?: ActivityLogInput,
  pathHint = 'admin'
): Promise<void> {
  assertAdminOnline();
  const batch = writeBatch(db);
  applyDeletes(batch);
  if (activity) {
    appendActivityToBatch(batch, activity);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, pathHint);
  }
}

export function subscribeToActivityLog(
  onData: (entries: ActivityLogEntry[]) => void,
  onError: (error: Error) => void,
  maxEntries = 10
): Unsubscribe {
  const path = 'activityLog';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(maxEntries)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: ActivityLogEntry[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          actorUid: typeof data.actorUid === 'string' ? data.actorUid : '',
          actorEmail: typeof data.actorEmail === 'string' ? data.actorEmail : '',
          action: (typeof data.action === 'string' ? data.action : 'update') as ActivityAction,
          entityType: (typeof data.entityType === 'string'
            ? data.entityType
            : 'data') as ActivityEntityType,
          entityId: typeof data.entityId === 'string' ? data.entityId : '',
          summary: typeof data.summary === 'string' ? data.summary : '',
          createdAt: toEpochMs(data.createdAt),
        };
      });
      onData(entries);
    },
    (error) => {
      onError(buildFirestoreError(error, OperationType.LIST, path));
    }
  );
}

import type { User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import {
  subscribeToAuthState,
  subscribeToIsAdmin,
  subscribeToUserProfile,
} from '../services/userService';
import type { UserProfile } from '../types';

export interface UseUserResult {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  loading: boolean;
  error: Error | null;
}

export function useUser(): UseUserResult {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;

    setLoading(true);
    let profileDone = false;
    let adminDone = false;
    const finishIfReady = () => {
      if (profileDone && adminDone) setLoading(false);
    };

    const unsubProfile = subscribeToUserProfile(
      uid,
      (nextProfile) => {
        setProfile(nextProfile);
        profileDone = true;
        finishIfReady();
      },
      (err) => {
        setError(err);
        profileDone = true;
        finishIfReady();
      }
    );

    const unsubAdmin = subscribeToIsAdmin(
      uid,
      (adminFlag) => {
        setIsAdmin(adminFlag);
        adminDone = true;
        finishIfReady();
      },
      (err) => {
        setError(err);
        adminDone = true;
        finishIfReady();
      }
    );

    return () => {
      unsubProfile();
      unsubAdmin();
    };
  }, [authReady, uid]);

  return { user, profile, isAdmin, authReady, loading, error };
}

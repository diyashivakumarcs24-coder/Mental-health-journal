// BloomApp/src/context/AuthContext.tsx
// Authentication + profile context

import React, {
  createContext, useContext, useEffect, useState, useCallback,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from 'firebase/auth';
import { subscribeToAuthState } from '../firebase/auth';
import { createUserProfile, getUserProfile, updateUserProfile } from '../firebase/firestore';
import type { UserProfile, Lang } from '../types';

const LANG_KEY = 'bloom_lang';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  lang: Lang;
  setLang: (l: Lang) => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  lang: 'en',
  setLang: () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLangState] = useState<Lang>('en');

  // Load persisted language preference
  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY).then(stored => {
      if (stored === 'en' || stored === 'hi' || stored === 'kn') {
        setLangState(stored);
      }
    });
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l);
  }, []);

  // Load / refresh profile for current user
  const refreshProfile = useCallback(async () => {
    if (!user) { setProfile(null); return; }
    const p = await getUserProfile(user.uid);
    setProfile(p);
  }, [user]);

  // Daily check-in streak update
  const updateStreak = useCallback(async (p: UserProfile) => {
    const today = new Date().toDateString();
    if (p.lastCheckIn === today) return; // already checked in today
    const newStreak = (p.streak ?? 0) + 1;
    await updateUserProfile(p.uid, { streak: newStreak, lastCheckIn: today });
    setProfile(prev => prev ? { ...prev, streak: newStreak, lastCheckIn: today } : prev);
  }, []);

  // Subscribe to auth state
  useEffect(() => {
    const unsub = subscribeToAuthState(async (u) => {
      setUser(u);
      if (u) {
        // Ensure profile document exists
        await createUserProfile(u);
        const p = await getUserProfile(u.uid);
        setProfile(p);
        if (p) await updateStreak(p);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, [updateStreak]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, lang, setLang, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

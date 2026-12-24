import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../lib/api';
import { supabase } from '../lib/supabase';
import type { Profile, SignUpInput } from '../types';

interface AuthContextValue {
  user: Profile | null;
  initializing: boolean;
  signIn: (email: string, password: string) => Promise<Profile>;
  signUp: (input: SignUpInput) => Promise<{ needsConfirmation: boolean; profile: Profile | null }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: { full_name?: string; phone?: string | null }) => Promise<Profile>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;

    api.auth
      .getCurrentProfile()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && active) setUser(null);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const profile = await api.auth.signIn(email, password);
    setUser(profile);
    return profile;
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const result = await api.auth.signUp(input);
    if (result.profile) setUser(result.profile);
    return result;
  }, []);

  const signOut = useCallback(async () => {
    await api.auth.signOut();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: { full_name?: string; phone?: string | null }) => {
      if (!user) throw new Error('You need to be signed in to update your profile.');
      const updated = await api.auth.updateProfile(user.id, patch);
      setUser(updated);
      return updated;
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, initializing, signIn, signUp, signOut, updateProfile }),
    [user, initializing, signIn, signUp, signOut, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider');
  return context;
}

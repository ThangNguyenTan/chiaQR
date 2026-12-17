import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  fetchUserProfile,
  upsertUserProfile,
  type UserProfile,
} from '../lib/cloudDb';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<{ error?: string }>;
  signInWithMagicLink: (email: string) => Promise<{ error?: string }>;
  signInWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithPassword: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<{ error?: string; needsEmailConfirm?: boolean }>;
  signOut: () => Promise<void>;
  saveProfile: (
    patch: Partial<Omit<UserProfile, 'id'>>,
  ) => Promise<UserProfile | null>;
}

export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    const params = new URLSearchParams(window.location.search);
    const oauthErrorDesc = params.get('error_description') || params.get('error');
    const oauthCode = params.get('code');
    const tokenHash = params.get('token_hash');
    const type = params.get('type');

    if (oauthErrorDesc) {
      setAuthError(`Đăng nhập thất bại: ${oauthErrorDesc}`);
      window.history.replaceState(null, '', window.location.pathname);
    }

    if (tokenHash) {
      supabase.auth
        .verifyOtp({
          token_hash: tokenHash,
          type:
            (type as
              | 'signup'
              | 'invite'
              | 'magiclink'
              | 'recovery'
              | 'email_change'
              | 'email') || 'email',
        })
        .finally(() => {
          window.history.replaceState(null, '', window.location.pathname);
        });
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAuthError(error.message);
      }
      setUser(data.session?.user ?? null);
      setLoading(false);
      if (oauthCode) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }
    let active = true;
    fetchUserProfile(user.id).then((loaded) => {
      if (!active) return;
      const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;
      const metaName =
        meta.full_name || meta.name || user.email?.split('@')[0] || 'Bạn';
      const metaAvatar = meta.avatar_url || meta.picture;

      if (loaded) {
        setProfile({
          ...loaded,
          displayName: loaded.displayName || metaName,
          avatarUrl: loaded.avatarUrl || metaAvatar,
        });
      } else {
        setProfile({
          id: user.id,
          displayName: metaName,
          avatarUrl: metaAvatar,
          isPro: false,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [user]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) {
      return { error: 'Chưa cấu hình kết nối Supabase (.env.local).' };
    }
    const redirectTo = `${window.location.origin}/chia-tien`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });
    if (error) {
      const msg = error.message || '';
      if (/unsupported provider|provider is not enabled/i.test(msg)) {
        return {
          error:
            'Đăng nhập Google chưa được bật trên Supabase Dashboard (Authentication -> Providers -> Google).',
        };
      }
      return { error: msg };
    }
    return {};
  }, []);

  const signInWithMagicLink = useCallback(async (email: string) => {
    if (!supabase) {
      return { error: 'Chưa cấu hình kết nối Supabase (.env.local).' };
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/chia-tien`,
      },
    });
    return error ? { error: error.message } : {};
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Chưa cấu hình kết nối Supabase (.env.local).' };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return error ? { error: error.message } : {};
  }, []);

  const signUpWithPassword = useCallback(
    async (email: string, password: string, displayName?: string) => {
      if (!supabase) {
        return { error: 'Chưa cấu hình kết nối Supabase (.env.local).' };
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/chia-tien`,
          data: displayName?.trim() ? { full_name: displayName.trim() } : undefined,
        },
      });
      if (error) return { error: error.message };
      return { needsEmailConfirm: !data.session };
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  }, []);

  const saveProfile = useCallback(
    async (patch: Partial<Omit<UserProfile, 'id'>>) => {
      if (!user) return null;
      const updated = await upsertUserProfile(user.id, patch);
      if (updated) {
        setProfile(updated);
      } else {
        setProfile((prev) =>
          prev ? { ...prev, ...patch } : { id: user.id, displayName: '', isPro: false, ...patch },
        );
      }
      return updated;
    },
    [user],
  );

  return {
    user,
    profile,
    loading,
    isConfigured: isSupabaseConfigured,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithMagicLink,
    signInWithPassword,
    signUpWithPassword,
    signOut,
    saveProfile,
  };
}

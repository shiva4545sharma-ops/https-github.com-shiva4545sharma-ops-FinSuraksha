import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  deleteUserAccount,
  fetchAuthStatus,
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  updateUserProfile,
  type AuthStatusInfo,
  type AuthUser,
  type NotificationPrefs
} from '../services/authService';
import type { LearningLevel } from '../data/learningPaths';

interface AuthContextValue {
  user: AuthUser | null;
  authStatus: AuthStatusInfo | null;
  loading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ user: AuthUser; progress: Record<string, unknown> }>;
  register: (payload: {
    displayName: string;
    email: string;
    password: string;
    preferredLanguage: string;
    learningLevel: LearningLevel;
    interestTopics?: string[];
    initialProgress?: Record<string, unknown>;
  }) => Promise<{ user: AuthUser; progress: Record<string, unknown> }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<{
    displayName: string;
    preferredLanguage: string;
    learningLevel: LearningLevel;
    interestTopics: string[];
    notificationPrefs: NotificationPrefs;
  }>) => Promise<AuthUser>;
  deleteAccount: (password: string) => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [status, current] = await Promise.all([fetchAuthStatus(), fetchCurrentUser()]);
      if (!active) return;
      setAuthStatus(status);
      if (current?.user) {
        setUser(current.user);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await loginUser({ email, password });
    setUser(result.user);
    return result;
  }, []);

  const register = useCallback(
    async (payload: {
      displayName: string;
      email: string;
      password: string;
      preferredLanguage: string;
      learningLevel: LearningLevel;
      interestTopics?: string[];
      initialProgress?: Record<string, unknown>;
    }) => {
      const result = await registerUser(payload);
      setUser(result.user);
      return result;
    },
    []
  );

  const signOut = useCallback(async () => {
    await logoutUser();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<{
      displayName: string;
      preferredLanguage: string;
      learningLevel: LearningLevel;
      interestTopics: string[];
      notificationPrefs: NotificationPrefs;
    }>) => {
      const updated = await updateUserProfile(patch);
      setUser(updated);
      return updated;
    },
    []
  );

  const deleteAccount = useCallback(async (password: string) => {
    const msg = await deleteUserAccount(password);
    setUser(null);
    return msg;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authStatus,
      loading,
      isAuthenticated: Boolean(user),
      signIn,
      register,
      signOut,
      updateProfile,
      deleteAccount
    }),
    [user, authStatus, loading, signIn, register, signOut, updateProfile, deleteAccount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

import type { LearningLevel } from '../data/learningPaths';

export interface NotificationPrefs {
  cyberAlertHighlights: boolean;
  learningReminders: boolean;
  saveConversationLocally: boolean;
}

export interface AuthUser {
  id: string;
  displayName: string;
  email: string;
  preferredLanguage: string;
  learningLevel: LearningLevel;
  interestTopics: string[];
  notificationPrefs: NotificationPrefs;
  createdAt: string;
  updatedAt: string;
}

export interface AuthStatusInfo {
  ok: boolean;
  sessionConfigured: boolean;
  storageMode: 'file' | 'tmp-ephemeral' | 'memory' | 'unavailable';
  isPersistentDatabase: boolean;
  note: string;
}

async function parseJsonSafe<T>(res: Response): Promise<{ ok: boolean; data: T & { error?: string } }> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    return {
      ok: false,
      data: { error: `Server returned HTTP ${res.status}. Account API may not be reachable.` } as T & { error?: string }
    };
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  return { ok: res.ok, data };
}

export async function fetchAuthStatus(): Promise<AuthStatusInfo> {
  try {
    const res = await fetch('/api/auth/status', { credentials: 'include' });
    const parsed = await parseJsonSafe<AuthStatusInfo>(res);
    if (parsed.ok) return parsed.data;
  } catch {
    // Offline/unreachable
  }
  return {
    ok: false,
    sessionConfigured: false,
    storageMode: 'unavailable',
    isPersistentDatabase: false,
    note: 'Account service is currently unreachable. You can continue learning as a Guest — all progress stays saved in this browser.'
  };
}

export async function fetchCurrentUser(): Promise<{ user: AuthUser; progress: Record<string, unknown> } | null> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) return null;
    const parsed = await parseJsonSafe<{ user: AuthUser; progress: Record<string, unknown> }>(res);
    return parsed.ok && parsed.data.user ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function registerUser(payload: {
  displayName: string;
  email: string;
  password: string;
  preferredLanguage: string;
  learningLevel: LearningLevel;
  interestTopics?: string[];
  initialProgress?: Record<string, unknown>;
}): Promise<{ user: AuthUser; progress: Record<string, unknown> }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload)
  });
  const parsed = await parseJsonSafe<{ user: AuthUser; progress: Record<string, unknown> }>(res);
  if (!parsed.ok || !parsed.data.user) {
    throw new Error(parsed.data.error || 'Could not create account.');
  }
  return parsed.data;
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser; progress: Record<string, unknown> }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload)
  });
  const parsed = await parseJsonSafe<{ user: AuthUser; progress: Record<string, unknown> }>(res);
  if (!parsed.ok || !parsed.data.user) {
    throw new Error(parsed.data.error || 'Sign in failed.');
  }
  return parsed.data;
}

export async function logoutUser(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
}

export async function requestPasswordReset(email: string): Promise<{
  message: string;
  emailDeliveryConfigured: boolean;
  devResetToken?: string;
}> {
  const res = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });
  const parsed = await parseJsonSafe<{
    message: string;
    emailDeliveryConfigured: boolean;
    devResetToken?: string;
  }>(res);
  if (!parsed.ok) {
    throw new Error(parsed.data.error || 'Could not request password reset.');
  }
  return parsed.data;
}

export async function confirmPasswordReset(payload: {
  email: string;
  token: string;
  newPassword: string;
}): Promise<{ message: string }> {
  const res = await fetch('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const parsed = await parseJsonSafe<{ message: string }>(res);
  if (!parsed.ok) {
    throw new Error(parsed.data.error || 'Could not reset password.');
  }
  return parsed.data;
}

export async function updateUserProfile(patch: Partial<{
  displayName: string;
  preferredLanguage: string;
  learningLevel: LearningLevel;
  interestTopics: string[];
  notificationPrefs: NotificationPrefs;
}>): Promise<AuthUser> {
  const res = await fetch('/api/user/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(patch)
  });
  const parsed = await parseJsonSafe<{ user: AuthUser }>(res);
  if (!parsed.ok || !parsed.data.user) {
    throw new Error(parsed.data.error || 'Could not update profile.');
  }
  return parsed.data.user;
}

export async function syncUserProgress(snapshot: Record<string, unknown>): Promise<void> {
  await fetch('/api/user/progress', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(snapshot)
  }).catch(() => {});
}

export async function deleteUserAccount(password: string): Promise<string> {
  const res = await fetch('/api/user/account', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ password })
  });
  const parsed = await parseJsonSafe<{ message: string }>(res);
  if (!parsed.ok) {
    throw new Error(parsed.data.error || 'Could not delete account.');
  }
  return parsed.data.message || 'Account deleted.';
}

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Express, Request, Response, NextFunction } from 'express';

const SESSION_COOKIE_NAME = 'fs_user_session';
const USER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_LEVELS = new Set(['beginner', 'intermediate', 'advanced']);
const VALID_INTEREST_TOPICS = new Set([
  'banking',
  'digital-payments',
  'financial-literacy',
  'cyber-safety',
  'learn-to-earn',
  'saving-budgeting',
  'loans-emi',
  'govt-schemes'
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CARD_LIKE_REGEX = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const AADHAAR_LIKE_REGEX = /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/;

export interface UserNotificationPrefs {
  cyberAlertHighlights: boolean;
  learningReminders: boolean;
  saveConversationLocally: boolean;
}

export interface UserQuizScore {
  score: number;
  total: number;
  updatedAt: string;
}

export interface UserQuizHistoryEntry {
  quizId: string;
  score: number;
  total: number;
  timestamp: string;
}

export interface RecentlyViewedVideo {
  id: string;
  viewedAt: string;
}

export interface UserProgressSnapshot {
  startedLessons: string[];
  completedLessons: string[];
  kycCheckedDocs: string[];
  completedVideoLessons: string[];
  recentlyViewedVideos: RecentlyViewedVideo[];
  completedAlertQuizzes: string[];
  dismissedAlertIds: string[];
  savedVideoIds: string[];
  savedLessonIds: string[];
  quizScores: Record<string, UserQuizScore>;
  quizHistory: UserQuizHistoryEntry[];
  activityDates: string[];
  updatedAt: string;
}

export interface StoredUserRecord {
  id: string;
  displayName: string;
  email: string;
  salt: string;
  passwordHash: string;
  preferredLanguage: string;
  learningLevel: 'beginner' | 'intermediate' | 'advanced';
  interestTopics: string[];
  notificationPrefs: UserNotificationPrefs;
  progress: UserProgressSnapshot;
  resetTokenHash?: string;
  resetTokenExpiresAt?: number;
  createdAt: string;
  updatedAt: string;
}

interface UsersStoreState {
  users: StoredUserRecord[];
}

export interface PublicUserDto {
  id: string;
  displayName: string;
  email: string;
  preferredLanguage: string;
  learningLevel: 'beginner' | 'intermediate' | 'advanced';
  interestTopics: string[];
  notificationPrefs: UserNotificationPrefs;
  createdAt: string;
  updatedAt: string;
}

function emptyProgress(): UserProgressSnapshot {
  return {
    startedLessons: [],
    completedLessons: [],
    kycCheckedDocs: [],
    completedVideoLessons: [],
    recentlyViewedVideos: [],
    completedAlertQuizzes: [],
    dismissedAlertIds: [],
    savedVideoIds: [],
    savedLessonIds: [],
    quizScores: {},
    quizHistory: [],
    activityDates: [],
    updatedAt: new Date().toISOString()
  };
}

function sanitizePlain(input: unknown, maxLen = 120): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeStringList(input: unknown, maxItems = 200, maxLen = 80): string[] {
  if (!Array.isArray(input)) return [];
  const unique = new Set<string>();
  for (const item of input) {
    if (typeof item === 'string') {
      const clean = sanitizePlain(item, maxLen);
      if (clean) unique.add(clean);
      if (unique.size >= maxItems) break;
    }
  }
  return Array.from(unique);
}

function sanitizeProgressSnapshot(raw: unknown): UserProgressSnapshot {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const quizScores: Record<string, UserQuizScore> = {};
  if (src.quizScores && typeof src.quizScores === 'object') {
    for (const [k, v] of Object.entries(src.quizScores as Record<string, unknown>).slice(0, 100)) {
      const key = sanitizePlain(k, 80);
      if (!key || !v || typeof v !== 'object') continue;
      const entry = v as Record<string, unknown>;
      const score = Number(entry.score);
      const total = Number(entry.total);
      if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0) continue;
      quizScores[key] = {
        score: Math.max(0, Math.min(Math.round(score), Math.round(total))),
        total: Math.round(total),
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt.slice(0, 40) : new Date().toISOString()
      };
    }
  }

  const quizHistory: UserQuizHistoryEntry[] = [];
  if (Array.isArray(src.quizHistory)) {
    for (const item of src.quizHistory.slice(-100)) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const quizId = sanitizePlain(entry.quizId, 80);
      const score = Number(entry.score);
      const total = Number(entry.total);
      if (!quizId || !Number.isFinite(score) || !Number.isFinite(total) || total <= 0) continue;
      quizHistory.push({
        quizId,
        score: Math.max(0, Math.min(Math.round(score), Math.round(total))),
        total: Math.round(total),
        timestamp: typeof entry.timestamp === 'string' ? entry.timestamp.slice(0, 40) : new Date().toISOString()
      });
    }
  }

  const recentlyViewedVideos: RecentlyViewedVideo[] = [];
  if (Array.isArray(src.recentlyViewedVideos)) {
    for (const item of src.recentlyViewedVideos.slice(0, 30)) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const id = sanitizePlain(entry.id, 80);
      if (!id) continue;
      recentlyViewedVideos.push({
        id,
        viewedAt: typeof entry.viewedAt === 'string' ? entry.viewedAt.slice(0, 40) : new Date().toISOString()
      });
    }
  }

  return {
    startedLessons: sanitizeStringList(src.startedLessons, 100),
    completedLessons: sanitizeStringList(src.completedLessons, 100),
    kycCheckedDocs: sanitizeStringList(src.kycCheckedDocs, 40),
    completedVideoLessons: sanitizeStringList(src.completedVideoLessons, 150),
    recentlyViewedVideos,
    completedAlertQuizzes: sanitizeStringList(src.completedAlertQuizzes, 100),
    dismissedAlertIds: sanitizeStringList(src.dismissedAlertIds, 100),
    savedVideoIds: sanitizeStringList(src.savedVideoIds, 150),
    savedLessonIds: sanitizeStringList(src.savedLessonIds, 100),
    quizScores,
    quizHistory,
    activityDates: sanitizeStringList(src.activityDates, 90, 20),
    updatedAt: new Date().toISOString()
  };
}

function toPublicUser(user: StoredUserRecord): PublicUserDto {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    preferredLanguage: user.preferredLanguage,
    learningLevel: user.learningLevel,
    interestTopics: user.interestTopics,
    notificationPrefs: user.notificationPrefs,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function timingSafeHexEqual(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function getUserSessionSecret(): string {
  const userSecret = process.env.USER_SESSION_SECRET?.trim();
  if (userSecret && userSecret.length >= 32) return userSecret;
  const adminSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (adminSecret && adminSecret.length >= 32) return `${adminSecret}:user`;
  if (IS_PROD) return '';
  return 'local-dev-user-session-secret-change-in-production-32ch';
}

function signPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

function createUserSessionToken(userId: string): { token: string; expiresAt: number } | null {
  const secret = getUserSessionSecret();
  if (!secret) return null;
  const expiresAt = Date.now() + USER_SESSION_TTL_MS;
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, scope: 'user', exp: expiresAt })
  ).toString('base64url');
  return { token: `${payload}.${signPayload(payload, secret)}`, expiresAt };
}

function verifyUserSessionToken(token: string | null): string | null {
  if (!token) return null;
  const secret = getUserSessionSecret();
  if (!secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = signPayload(payload, secret);
  const bufA = Buffer.from(sig);
  const bufB = Buffer.from(expected);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: unknown;
      scope?: unknown;
      exp?: unknown;
    };
    if (
      decoded.scope === 'user' &&
      typeof decoded.sub === 'string' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    ) {
      return decoded.sub;
    }
    return null;
  } catch {
    return null;
  }
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

function extractUserToken(req: Request): string | null {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) return cookies[SESSION_COOKIE_NAME];
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const tok = auth.slice('Bearer '.length).trim();
    return tok || null;
  }
  return null;
}

function setSessionCookie(res: Response, token: string, expiresAt: number) {
  const maxAgeSec = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  const flags = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    'SameSite=Lax',
    ...(IS_PROD ? ['Secure'] : [])
  ];
  res.setHeader('Set-Cookie', flags.join('; '));
}

function clearSessionCookie(res: Response) {
  const flags = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    'SameSite=Lax',
    ...(IS_PROD ? ['Secure'] : [])
  ];
  res.setHeader('Set-Cookie', flags.join('; '));
}

export function mountUserAuthRoutes(
  app: Express,
  dataDir: string,
  validLanguages: Set<string>,
  createRateLimiter: (maxRequests: number, windowMs: number) => (req: Request, res: Response, next: NextFunction) => void
) {
  const primaryFile = path.join(dataDir, 'users.json');
  const tmpFile = path.join(os.tmpdir(), 'finsuraksha-users.json');
  let memoryStore: UsersStoreState = { users: [] };
  let storageMode: 'file' | 'tmp-ephemeral' | 'memory' = 'file';

  function resolveWritableFile(): string | null {
    for (const candidate of [primaryFile, tmpFile]) {
      try {
        const dir = path.dirname(candidate);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        if (candidate === primaryFile) storageMode = 'file';
        else storageMode = 'tmp-ephemeral';
        return candidate;
      } catch {
        // Try next writable location
      }
    }
    storageMode = 'memory';
    return null;
  }

  function readStore(): UsersStoreState {
    for (const candidate of [primaryFile, tmpFile]) {
      try {
        if (fs.existsSync(candidate)) {
          const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8')) as Partial<UsersStoreState>;
          if (Array.isArray(parsed.users)) {
            memoryStore = { users: parsed.users };
            storageMode = candidate === primaryFile ? 'file' : 'tmp-ephemeral';
            return memoryStore;
          }
        }
      } catch {
        // Continue
      }
    }
    return memoryStore;
  }

  function writeStore(next: UsersStoreState) {
    memoryStore = next;
    const target = resolveWritableFile();
    if (!target) return;
    try {
      fs.writeFileSync(target, JSON.stringify(next, null, 2), 'utf8');
    } catch {
      storageMode = 'memory';
    }
  }

  function requireUserAuth(req: Request, res: Response, next: NextFunction) {
    const userId = verifyUserSessionToken(extractUserToken(req));
    if (!userId) {
      res.status(401).json({ error: 'Please sign in to access your account.' });
      return;
    }
    const store = readStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      clearSessionCookie(res);
      res.status(401).json({ error: 'Your session is no longer valid. Please sign in again.' });
      return;
    }
    (req as Request & { authUserId?: string }).authUserId = user.id;
    next();
  }

  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const sessionConfigured = Boolean(getUserSessionSecret());
    readStore();
    res.json({
      ok: true,
      sessionConfigured,
      storageMode,
      isPersistentDatabase: false,
      note:
        storageMode === 'file'
          ? 'Local file storage active. Connect a persistent database (e.g., Postgres/Supabase) for multi-instance production.'
          : 'Serverless/ephemeral storage active. Guest learning is always persisted in your browser; connect a database for durable cross-device accounts.'
    });
  });

  app.post(
    '/api/auth/register',
    createRateLimiter(12, 15 * 60_000),
    (req: Request, res: Response) => {
      if (!getUserSessionSecret()) {
        res.status(503).json({
          error:
            'Account sessions are not configured on this server yet. Set USER_SESSION_SECRET (32+ chars) in Vercel, or continue with Guest Learning.'
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const displayName = sanitizePlain(body.displayName, 60);
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 120) : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const preferredLanguage =
        typeof body.preferredLanguage === 'string' && validLanguages.has(body.preferredLanguage)
          ? body.preferredLanguage
          : 'en';
      const learningLevel =
        typeof body.learningLevel === 'string' && VALID_LEVELS.has(body.learningLevel)
          ? (body.learningLevel as 'beginner' | 'intermediate' | 'advanced')
          : 'beginner';

      if (!displayName || displayName.length < 2) {
        res.status(400).json({ error: 'Please enter a display name (at least 2 characters).' });
        return;
      }
      if (CARD_LIKE_REGEX.test(displayName) || AADHAAR_LIKE_REGEX.test(displayName)) {
        res.status(400).json({ error: 'For your safety, never enter card, Aadhaar, OTP, or PIN numbers.' });
        return;
      }
      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
        return;
      }

      const store = readStore();
      if (store.users.some((u) => u.email === email)) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPasswordScrypt(password, salt);
      const now = new Date().toISOString();

      const interestTopics = Array.isArray(body.interestTopics)
        ? body.interestTopics
            .filter((t): t is string => typeof t === 'string' && VALID_INTEREST_TOPICS.has(t))
            .slice(0, 8)
        : ['banking', 'digital-payments', 'cyber-safety'];

      const newUser: StoredUserRecord = {
        id: `usr-${crypto.randomUUID()}`,
        displayName,
        email,
        salt,
        passwordHash,
        preferredLanguage,
        learningLevel,
        interestTopics,
        notificationPrefs: {
          cyberAlertHighlights: true,
          learningReminders: true,
          saveConversationLocally: false
        },
        progress: body.initialProgress ? sanitizeProgressSnapshot(body.initialProgress) : emptyProgress(),
        createdAt: now,
        updatedAt: now
      };

      store.users.push(newUser);
      writeStore(store);

      const session = createUserSessionToken(newUser.id);
      if (session) {
        setSessionCookie(res, session.token, session.expiresAt);
      }
      res.status(201).json({
        user: toPublicUser(newUser),
        progress: newUser.progress,
        token: session?.token
      });
    }
  );

  app.post(
    '/api/auth/login',
    createRateLimiter(15, 15 * 60_000),
    (req: Request, res: Response) => {
      if (!getUserSessionSecret()) {
        res.status(503).json({
          error:
            'Account sessions are not configured on this server yet. Set USER_SESSION_SECRET (32+ chars) in Vercel, or continue with Guest Learning.'
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (!EMAIL_REGEX.test(email) || !password) {
        res.status(400).json({ error: 'Please enter your email and password.' });
        return;
      }

      const store = readStore();
      const user = store.users.find((u) => u.email === email);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const computed = hashPasswordScrypt(password, user.salt);
      if (!timingSafeHexEqual(computed, user.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const session = createUserSessionToken(user.id);
      if (session) {
        setSessionCookie(res, session.token, session.expiresAt);
      }
      res.json({
        user: toPublicUser(user),
        progress: user.progress,
        token: session?.token
      });
    }
  );

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireUserAuth, (req: Request, res: Response) => {
    const userId = (req as Request & { authUserId?: string }).authUserId;
    const store = readStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: toPublicUser(user), progress: user.progress });
  });

  app.post(
    '/api/auth/forgot-password',
    createRateLimiter(8, 15 * 60_000),
    (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }

      const store = readStore();
      const user = store.users.find((u) => u.email === email);
      let devResetToken: string | undefined;

      if (user) {
        const rawToken = crypto.randomBytes(12).toString('hex');
        user.resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        user.resetTokenExpiresAt = Date.now() + RESET_TOKEN_TTL_MS;
        user.updatedAt = new Date().toISOString();
        writeStore(store);
        if (!IS_PROD) {
          devResetToken = rawToken;
        }
      }

      // Never reveal whether the email exists in production
      res.json({
        ok: true,
        emailDeliveryConfigured: false,
        message:
          'If an account exists for that email, a password reset code was generated. Note: email delivery (SMTP) is not configured on this server yet.',
        ...(devResetToken ? { devResetToken } : {})
      });
    }
  );

  app.post(
    '/api/auth/reset-password',
    createRateLimiter(10, 15 * 60_000),
    (req: Request, res: Response) => {
      const body = req.body as Record<string, unknown>;
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const resetToken = typeof body.token === 'string' ? body.token.trim() : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

      if (!EMAIL_REGEX.test(email) || !resetToken || newPassword.length < 8 || newPassword.length > 128) {
        res.status(400).json({
          error: 'Provide a valid email, reset code, and new password (at least 8 characters).'
        });
        return;
      }

      const store = readStore();
      const user = store.users.find((u) => u.email === email);
      if (!user || !user.resetTokenHash || !user.resetTokenExpiresAt) {
        res.status(400).json({ error: 'Invalid or expired reset code.' });
        return;
      }
      if (user.resetTokenExpiresAt <= Date.now()) {
        user.resetTokenHash = undefined;
        user.resetTokenExpiresAt = undefined;
        writeStore(store);
        res.status(400).json({ error: 'Reset code has expired. Please request a new one.' });
        return;
      }

      const tokenDigest = crypto.createHash('sha256').update(resetToken).digest('hex');
      if (!timingSafeHexEqual(tokenDigest, user.resetTokenHash)) {
        res.status(400).json({ error: 'Invalid or expired reset code.' });
        return;
      }

      const newSalt = crypto.randomBytes(16).toString('hex');
      user.salt = newSalt;
      user.passwordHash = hashPasswordScrypt(newPassword, newSalt);
      user.resetTokenHash = undefined;
      user.resetTokenExpiresAt = undefined;
      user.updatedAt = new Date().toISOString();
      writeStore(store);

      res.json({ ok: true, message: 'Password updated securely. You can now sign in.' });
    }
  );

  app.put('/api/user/profile', requireUserAuth, (req: Request, res: Response) => {
    const userId = (req as Request & { authUserId?: string }).authUserId;
    const body = req.body as Record<string, unknown>;
    const store = readStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    if (typeof body.displayName === 'string') {
      const cleanName = sanitizePlain(body.displayName, 60);
      if (cleanName.length >= 2) user.displayName = cleanName;
    }
    if (typeof body.preferredLanguage === 'string' && validLanguages.has(body.preferredLanguage)) {
      user.preferredLanguage = body.preferredLanguage;
    }
    if (typeof body.learningLevel === 'string' && VALID_LEVELS.has(body.learningLevel)) {
      user.learningLevel = body.learningLevel as 'beginner' | 'intermediate' | 'advanced';
    }
    if (Array.isArray(body.interestTopics)) {
      user.interestTopics = body.interestTopics
        .filter((t): t is string => typeof t === 'string' && VALID_INTEREST_TOPICS.has(t))
        .slice(0, 8);
    }
    if (body.notificationPrefs && typeof body.notificationPrefs === 'object') {
      const prefs = body.notificationPrefs as Record<string, unknown>;
      user.notificationPrefs = {
        cyberAlertHighlights: Boolean(prefs.cyberAlertHighlights ?? user.notificationPrefs.cyberAlertHighlights),
        learningReminders: Boolean(prefs.learningReminders ?? user.notificationPrefs.learningReminders),
        saveConversationLocally: Boolean(prefs.saveConversationLocally ?? user.notificationPrefs.saveConversationLocally)
      };
    }

    user.updatedAt = new Date().toISOString();
    writeStore(store);
    res.json({ user: toPublicUser(user) });
  });

  app.get('/api/user/progress', requireUserAuth, (req: Request, res: Response) => {
    const userId = (req as Request & { authUserId?: string }).authUserId;
    const store = readStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ progress: user.progress });
  });

  app.put('/api/user/progress', requireUserAuth, (req: Request, res: Response) => {
    const userId = (req as Request & { authUserId?: string }).authUserId;
    const store = readStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.progress = sanitizeProgressSnapshot(req.body);
    user.updatedAt = new Date().toISOString();
    writeStore(store);
    res.json({ progress: user.progress });
  });

  app.delete('/api/user/account', requireUserAuth, (req: Request, res: Response) => {
    const userId = (req as Request & { authUserId?: string }).authUserId;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';

    const store = readStore();
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx < 0) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const user = store.users[idx];
    if (!password) {
      res.status(400).json({ error: 'Please confirm your password to delete your account.' });
      return;
    }
    const computed = hashPasswordScrypt(password, user.salt);
    if (!timingSafeHexEqual(computed, user.passwordHash)) {
      res.status(401).json({ error: 'Incorrect password. Account was not deleted.' });
      return;
    }

    store.users.splice(idx, 1);
    writeStore(store);
    clearSessionCookie(res);
    res.json({ ok: true, message: 'Your account and stored learning progress have been permanently deleted.' });
  });
}

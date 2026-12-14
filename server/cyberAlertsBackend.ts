import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, Request, Response, NextFunction } from 'express';

export const VALID_ALERT_CATEGORIES = new Set([
  'upi-payment-scams',
  'otp-pin-fraud',
  'fake-banking-calls',
  'phishing-messages',
  'fake-websites-links',
  'job-earning-scams',
  'social-media-scams',
  'online-shopping-fraud',
  'fake-loan-apps',
  'identity-theft',
  'investment-scams',
  'new-cyber-advisories'
]);

const VALID_ALERT_SEVERITIES = new Set(['high', 'medium', 'awareness']);
const VALID_ALERT_LANGS = new Set(['en', 'hi', 'kn', 'te', 'ta', 'ml']);
const VALID_RELATED_PAGES = new Set([
  'home',
  'banking',
  'digital-payments',
  'financial-literacy',
  'cyber-safety',
  'learn-to-earn',
  'watch-and-learn',
  'voice-assistant',
  'cyber-alerts',
  'about'
]);

const ALLOWED_OFFICIAL_FEED_HOSTS = new Set([
  'www.cert-in.org.in',
  'cert-in.org.in',
  'www.rbi.org.in',
  'rbi.org.in',
  'www.npci.org.in',
  'npci.org.in',
  'cybercrime.gov.in'
]);

interface QuizPayload {
  q: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface LocalizedAlertPayload {
  reviewed: boolean;
  title: string;
  shortDescription: string;
  whatIsThreat: string;
  howToRecognize: string[];
  whatUsersShouldDo: string[];
  neverShare: string[];
  recommendedSafetyActions: string[];
  fictionalExample: string;
  voiceScript: string;
  captions: string[];
  quiz: QuizPayload[];
}

interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  note: string;
}

export interface ServerCyberAlertRecord {
  id: string;
  category: string;
  severity: 'high' | 'medium' | 'awareness';
  sourceId: string;
  originalSource: string;
  originalSourceUrl: string;
  originalTitle: string;
  originalContent: string;
  originalLanguage: string;
  publishedDate: string;
  retrievedDate: string;
  lastUpdatedDate?: string;
  verificationStatus: 'pending_review' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: string;
  publicationStatus: 'published' | 'draft' | 'withdrawn';
  relatedPage: string;
  isBuiltInSeed?: boolean;
  auditHistory: AuditEntry[];
  localized: Record<string, LocalizedAlertPayload>;
}

interface SourceSyncStatusRecord {
  sourceId: 'cert-in' | 'rbi' | 'npci' | 'cybercrime-portal';
  sourceName: string;
  officialWebsite: string;
  feedUrl: string;
  status: 'ok' | 'source-unavailable' | 'manual-verification-pending';
  lastCheckedAt: string | null;
  lastSuccessfulUpdateAt: string | null;
  lastItemsCollected: number;
  errorMessage?: string;
}

interface AlertStoreFile {
  customAlerts: ServerCyberAlertRecord[];
  builtInOverrides: Record<string, Partial<ServerCyberAlertRecord>>;
  syncStatus: {
    updateMode: 'periodic';
    periodicIntervalMinutes: number;
    lastCheckedAt: string | null;
    lastSuccessfulUpdateAt: string | null;
    sources: SourceSyncStatusRecord[];
  };
}

const DEFAULT_SOURCES: SourceSyncStatusRecord[] = [
  {
    sourceId: 'cert-in',
    sourceName: 'CERT-In (Indian Computer Emergency Response Team)',
    officialWebsite: 'https://www.cert-in.org.in/',
    feedUrl: 'https://www.cert-in.org.in/',
    status: 'manual-verification-pending',
    lastCheckedAt: null,
    lastSuccessfulUpdateAt: null,
    lastItemsCollected: 0
  },
  {
    sourceId: 'rbi',
    sourceName: 'RBI (Reserve Bank of India)',
    officialWebsite: 'https://www.rbi.org.in/',
    feedUrl: 'https://www.rbi.org.in/pressreleases_rss.xml',
    status: 'manual-verification-pending',
    lastCheckedAt: null,
    lastSuccessfulUpdateAt: null,
    lastItemsCollected: 0
  },
  {
    sourceId: 'npci',
    sourceName: 'NPCI (National Payments Corporation of India)',
    officialWebsite: 'https://www.npci.org.in/',
    feedUrl: 'https://www.npci.org.in/',
    status: 'manual-verification-pending',
    lastCheckedAt: null,
    lastSuccessfulUpdateAt: null,
    lastItemsCollected: 0
  },
  {
    sourceId: 'cybercrime-portal',
    sourceName: 'National Cyber Crime Reporting Portal / I4C (MHA)',
    officialWebsite: 'https://cybercrime.gov.in/',
    feedUrl: 'https://cybercrime.gov.in/',
    status: 'manual-verification-pending',
    lastCheckedAt: null,
    lastSuccessfulUpdateAt: null,
    lastItemsCollected: 0
  }
];

function sanitizeText(input: unknown, maxLen = 4000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeStringArray(input: unknown, maxItems = 10, itemMax = 400): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((item) => sanitizeText(item, itemMax))
    .filter(Boolean)
    .slice(0, maxItems);
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  // Block IPv4 loopback / private / link-local
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

export function isSafePublicSourceUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (isPrivateOrLocalHostname(parsed.hostname)) return false;
    return parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

function isAllowlistedOfficialFeedUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (isPrivateOrLocalHostname(parsed.hostname)) return false;
    return ALLOWED_OFFICIAL_FEED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function sanitizeQuizArray(input: unknown): QuizPayload[] {
  if (!Array.isArray(input)) return [];
  const valid: QuizPayload[] = [];
  for (const raw of input.slice(0, 5)) {
    if (typeof raw !== 'object' || raw === null) continue;
    const row = raw as Record<string, unknown>;
    const q = sanitizeText(row.q, 300);
    const explanation = sanitizeText(row.explanation, 450);
    const options = sanitizeStringArray(row.options, 5, 220);
    const correct = typeof row.correct === 'number' && Number.isInteger(row.correct) ? row.correct : 0;
    if (q && options.length >= 2) {
      valid.push({
        q,
        options,
        correct: Math.max(0, Math.min(correct, options.length - 1)),
        explanation: explanation || q
      });
    }
  }
  return valid;
}

function sanitizeLocalizedPayload(
  input: unknown,
  fallback?: LocalizedAlertPayload
): LocalizedAlertPayload | null {
  if (typeof input !== 'object' || input === null) return null;
  const raw = input as Record<string, unknown>;
  const title = sanitizeText(raw.title, 220) || fallback?.title || '';
  const shortDescription = sanitizeText(raw.shortDescription, 600) || fallback?.shortDescription || '';
  if (!title && !shortDescription) return null;

  const whatIsThreat =
    sanitizeText(raw.whatIsThreat, 1200) || fallback?.whatIsThreat || shortDescription;
  const howToRecognize = sanitizeStringArray(raw.howToRecognize, 8, 350);
  const whatUsersShouldDo = sanitizeStringArray(raw.whatUsersShouldDo, 8, 350);
  const neverShare = sanitizeStringArray(raw.neverShare, 8, 160);
  const recommendedSafetyActions = sanitizeStringArray(raw.recommendedSafetyActions, 8, 350);
  const captions = sanitizeStringArray(raw.captions, 10, 320);
  const quiz = sanitizeQuizArray(raw.quiz);

  const safeShortDesc = shortDescription || title;
  const safeVoice =
    sanitizeText(raw.voiceScript, 2000) ||
    fallback?.voiceScript ||
    `${title}. ${safeShortDesc}`;

  return {
    reviewed: Boolean(raw.reviewed),
    title,
    shortDescription: safeShortDesc,
    whatIsThreat: whatIsThreat || safeShortDesc,
    howToRecognize:
      howToRecognize.length > 0
        ? howToRecognize
        : fallback?.howToRecognize ?? ['Verify official website or app notice directly before acting.'],
    whatUsersShouldDo:
      whatUsersShouldDo.length > 0
        ? whatUsersShouldDo
        : fallback?.whatUsersShouldDo ?? ['Check directly through your official bank branch or helpline.'],
    neverShare:
      neverShare.length > 0
        ? neverShare
        : fallback?.neverShare ?? ['OTP', 'UPI PIN', 'ATM PIN', 'Banking Password'],
    recommendedSafetyActions:
      recommendedSafetyActions.length > 0
        ? recommendedSafetyActions
        : fallback?.recommendedSafetyActions ?? [safeShortDesc],
    fictionalExample:
      sanitizeText(raw.fictionalExample, 800) ||
      fallback?.fictionalExample ||
      'Always verify unsolicited calls or links with your official bank portal before taking any action.',
    voiceScript: safeVoice,
    captions: captions.length > 0 ? captions : fallback?.captions ?? [safeShortDesc],
    quiz:
      quiz.length > 0
        ? quiz
        : fallback?.quiz ?? [
            {
              q: `What is the key safety rule for "${title}"?`,
              options: [
                'Verify directly through official bank or government portals and never share OTP/PIN',
                'Share OTP quickly to resolve urgent threats',
                'Install screen-sharing apps for callers'
              ],
              correct: 0,
              explanation: `${safeShortDesc} Never share OTPs, UPI PINs, or passwords with anyone.`
            }
          ]
  };
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferCategoryFromText(text: string): string {
  const t = text.toLowerCase();
  if (t.includes('upi') || t.includes('qr')) return 'upi-payment-scams';
  if (t.includes('otp') || t.includes('pin') || t.includes('cvv')) return 'otp-pin-fraud';
  if (t.includes('digital arrest') || t.includes('impersonat') || t.includes('call')) return 'fake-banking-calls';
  if (t.includes('phish') || t.includes('smish') || t.includes('kyc')) return 'phishing-messages';
  if (t.includes('loan') || t.includes('lending')) return 'fake-loan-apps';
  if (t.includes('invest') || t.includes('ponzi') || t.includes('trading')) return 'investment-scams';
  if (t.includes('job') || t.includes('task')) return 'job-earning-scams';
  if (t.includes('aadhaar') || t.includes('identity') || t.includes('sim')) return 'identity-theft';
  return 'new-cyber-advisories';
}

const CYBER_KEYWORDS =
  /\b(cyber|fraud|scam|phish|upi|otp|digital arrest|malware|advisory|caution|vulnerability|lending app|unauthorized|security|impersonat|payment safety)\b/i;

export function mountCyberAlertsRoutes(
  app: Express,
  dataDir: string,
  requireAdminAuth: (req: Request, res: Response, next: NextFunction) => void,
  createRateLimiter: (maxReq: number, windowMs: number) => (req: Request, res: Response, next: NextFunction) => void
) {
  const alertsFile = path.resolve(dataDir, 'cyber-alerts.json');
  if (!alertsFile.startsWith(path.resolve(dataDir) + path.sep)) {
    throw new Error('Unsafe cyber-alerts storage path.');
  }

  let inMemoryFallback: AlertStoreFile | null = null;
  let refreshInFlight: Promise<AlertStoreFile['syncStatus']> | null = null;

  function createInitialStore(): AlertStoreFile {
    return {
      customAlerts: [],
      builtInOverrides: {},
      syncStatus: {
        updateMode: 'periodic',
        periodicIntervalMinutes: 60,
        lastCheckedAt: null,
        lastSuccessfulUpdateAt: null,
        sources: DEFAULT_SOURCES.map((s) => ({ ...s }))
      }
    };
  }

  function readStore(): AlertStoreFile {
    if (inMemoryFallback) return inMemoryFallback;
    try {
      if (fs.existsSync(alertsFile)) {
        const parsed = JSON.parse(fs.readFileSync(alertsFile, 'utf8')) as Partial<AlertStoreFile>;
        return {
          customAlerts: Array.isArray(parsed.customAlerts) ? parsed.customAlerts : [],
          builtInOverrides:
            parsed.builtInOverrides && typeof parsed.builtInOverrides === 'object'
              ? parsed.builtInOverrides
              : {},
          syncStatus: parsed.syncStatus?.sources
            ? parsed.syncStatus
            : createInitialStore().syncStatus
        };
      }
    } catch {
      // fallback cleanly
    }
    return createInitialStore();
  }

  function writeStore(next: AlertStoreFile): void {
    inMemoryFallback = next;
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      fs.writeFileSync(alertsFile, JSON.stringify(next, null, 2), 'utf8');
    } catch {
      // keep in-memory copy safely
    }
  }

  async function safeFetchOfficialFeed(source: SourceSyncStatusRecord): Promise<{
    status: SourceSyncStatusRecord['status'];
    collected: ServerCyberAlertRecord[];
    errorMessage?: string;
  }> {
    if (!isAllowlistedOfficialFeedUrl(source.feedUrl)) {
      return {
        status: 'source-unavailable',
        collected: [],
        errorMessage: 'Blocked non-allowlisted URL.'
      };
    }

    // RBI has a genuine XML RSS feed (`pressreleases_rss.xml`).
    // Portals without an official public RSS/JSON API are marked cleanly as manual-verification-pending
    // after verifying HTTPS connectivity (never scraping restricted web pages).
    if (source.sourceId === 'npci' || source.sourceId === 'cybercrime-portal' || source.sourceId === 'cert-in') {
      try {
        const resp = await fetch(source.feedUrl, {
          method: 'HEAD',
          redirect: 'manual',
          signal: AbortSignal.timeout(4500),
          headers: { 'User-Agent': 'FinSuraksha-Education-Checker/1.0' }
        });
        if (resp.status >= 200 && resp.status < 400) {
          return {
            status: 'manual-verification-pending',
            collected: [],
            errorMessage:
              'Official portal reachable; no unauthenticated RSS feed available for auto-import—use Add Advisory after manual verification.'
          };
        }
        return {
          status: 'source-unavailable',
          collected: [],
          errorMessage: `Portal returned HTTP ${resp.status}. Manual entry remains available.`
        };
      } catch {
        return {
          status: 'source-unavailable',
          collected: [],
          errorMessage: 'Official source unreachable from server network right now.'
        };
      }
    }

    // Official RBI RSS Feed
    try {
      const resp = await fetch(source.feedUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(5500),
        headers: {
          Accept: 'application/rss+xml, application/xml, text/xml',
          'User-Agent': 'FinSuraksha-Education-Checker/1.0'
        }
      });

      if (!resp.ok) {
        return {
          status: 'source-unavailable',
          collected: [],
          errorMessage: `Official feed returned HTTP ${resp.status}.`
        };
      }

      const xml = (await resp.text()).slice(0, 1_000_000);
      const items = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].slice(0, 20);
      if (items.length === 0) {
        return {
          status: 'manual-verification-pending',
          collected: [],
          errorMessage: 'Official response contained no RSS advisory items.'
        };
      }

      const collected: ServerCyberAlertRecord[] = [];
      const nowIso = new Date().toISOString();

      for (const match of items) {
        const block = match[1];
        const rawTitle = decodeXmlEntities((block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1] ?? '');
        const rawLink = decodeXmlEntities((block.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i) ?? [])[1] ?? '');
        const rawDesc = decodeXmlEntities(
          (block.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i) ?? [])[1] ?? ''
        );
        const rawPubDate = decodeXmlEntities(
          (block.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i) ?? [])[1] ?? ''
        );

        const title = sanitizeText(rawTitle, 200);
        const desc = sanitizeText(rawDesc || title, 550);
        if (!title || !CYBER_KEYWORDS.test(`${title} ${desc}`)) continue;
        if (!rawLink || !isSafePublicSourceUrl(rawLink)) continue;

        let pubIso = nowIso.slice(0, 10);
        const parsedTime = Date.parse(rawPubDate);
        if (!Number.isNaN(parsedTime)) {
          pubIso = new Date(parsedTime).toISOString().slice(0, 10);
        }

        const cat = inferCategoryFromText(`${title} ${desc}`);
        collected.push({
          id: `feed-${source.sourceId}-${crypto.createHash('sha1').update(rawLink).digest('hex').slice(0, 10)}`,
          category: cat,
          severity: 'medium',
          sourceId: source.sourceId,
          originalSource: source.sourceName,
          originalSourceUrl: rawLink,
          originalTitle: title,
          originalContent: desc,
          originalLanguage: 'en',
          publishedDate: pubIso,
          retrievedDate: nowIso,
          lastUpdatedDate: nowIso.slice(0, 10),
          verificationStatus: 'pending_review',
          publicationStatus: 'draft',
          relatedPage: 'cyber-safety',
          auditHistory: [
            {
              id: `aud-${crypto.randomUUID().slice(0, 8)}`,
              timestamp: nowIso,
              actor: 'Official Feed Collector',
              action: 'collected',
              note: `Collected from ${source.sourceName} RSS; awaiting human simplification, regional review, and admin approval.`
            }
          ],
          localized: {
            en: {
              reviewed: false,
              title,
              shortDescription: desc,
              whatIsThreat: desc,
              howToRecognize: ['Verify directly via the linked official RBI advisory before taking any action.'],
              whatUsersShouldDo: ['Follow official instructions in the source advisory carefully.'],
              neverShare: ['OTP', 'UPI PIN', 'ATM PIN', 'Banking Password'],
              recommendedSafetyActions: ['Read the official advisory and check inside your official bank portal.'],
              fictionalExample: 'Always cross-check banking notices on official bank portals rather than unverified messages.',
              voiceScript: `${title}. ${desc}`,
              captions: [desc],
              quiz: [
                {
                  q: 'When reading a new official banking advisory, what should you always protect?',
                  options: [
                    'Never share your OTP, UPI PIN, ATM PIN, or password with anyone',
                    'Share credentials with unverified callers',
                    'Download random chat attachments'
                  ],
                  correct: 0,
                  explanation: 'Official advisories remind citizens never to share secret OTPs or PINs.'
                }
              ]
            }
          }
        });
      }

      return {
        status: 'ok',
        collected
      };
    } catch {
      return {
        status: 'source-unavailable',
        collected: [],
        errorMessage: 'Could not retrieve RSS feed cleanly from official server.'
      };
    }
  }

  async function runFeedSync(): Promise<AlertStoreFile['syncStatus']> {
    if (refreshInFlight) return refreshInFlight;

    refreshInFlight = (async () => {
      const store = readStore();
      const nowIso = new Date().toISOString();
      const existingUrls = new Set(
        store.customAlerts.map((a) => a.originalSourceUrl.toLowerCase())
      );
      const existingTitles = new Set(
        store.customAlerts.map((a) => a.originalTitle.toLowerCase())
      );

      let anyOk = false;
      const updatedSources: SourceSyncStatusRecord[] = [];

      for (const src of DEFAULT_SOURCES) {
        const prev = store.syncStatus.sources.find((s) => s.sourceId === src.sourceId) ?? src;
        const result = await safeFetchOfficialFeed(src);

        let newAdded = 0;
        for (const item of result.collected) {
          if (
            !existingUrls.has(item.originalSourceUrl.toLowerCase()) &&
            !existingTitles.has(item.originalTitle.toLowerCase())
          ) {
            store.customAlerts.unshift(item);
            existingUrls.add(item.originalSourceUrl.toLowerCase());
            existingTitles.add(item.originalTitle.toLowerCase());
            newAdded += 1;
          }
        }

        if (result.status === 'ok') {
          anyOk = true;
        }

        updatedSources.push({
          ...src,
          status: result.status,
          lastCheckedAt: nowIso,
          lastSuccessfulUpdateAt:
            result.status === 'ok' ? nowIso : prev.lastSuccessfulUpdateAt,
          lastItemsCollected: newAdded,
          ...(result.errorMessage ? { errorMessage: result.errorMessage } : {})
        });
      }

      store.syncStatus = {
        updateMode: 'periodic',
        periodicIntervalMinutes: 60,
        lastCheckedAt: nowIso,
        lastSuccessfulUpdateAt: anyOk ? nowIso : store.syncStatus.lastSuccessfulUpdateAt,
        sources: updatedSources
      };

      writeStore(store);
      return store.syncStatus;
    })().finally(() => {
      refreshInFlight = null;
    });

    return refreshInFlight;
  }

  // Public Feed: ONLY approved & published advisories + public sync metadata
  app.get('/api/alerts', (_req: Request, res: Response) => {
    const store = readStore();
    const publishedCustom = store.customAlerts.filter(
      (a) => a.verificationStatus === 'approved' && a.publicationStatus === 'published'
    );

    const publicOverrides: Record<string, Partial<ServerCyberAlertRecord>> = {};
    for (const [id, ov] of Object.entries(store.builtInOverrides)) {
      publicOverrides[id] = {
        ...(ov.category ? { category: ov.category } : {}),
        ...(ov.severity ? { severity: ov.severity } : {}),
        ...(ov.publicationStatus ? { publicationStatus: ov.publicationStatus } : {}),
        ...(ov.verificationStatus ? { verificationStatus: ov.verificationStatus } : {}),
        ...(ov.lastUpdatedDate ? { lastUpdatedDate: ov.lastUpdatedDate } : {}),
        ...(ov.localized ? { localized: ov.localized } : {})
      };
    }

    res.json({
      alerts: publishedCustom,
      builtInOverrides: publicOverrides,
      syncStatus: store.syncStatus
    });
  });

  // Admin Full Alerts Feed (includes pending review, rejected, withdrawn, drafts & audit logs)
  app.get('/api/admin/alerts', requireAdminAuth, (_req: Request, res: Response) => {
    const store = readStore();
    res.json({
      alerts: store.customAlerts,
      builtInOverrides: store.builtInOverrides,
      syncStatus: store.syncStatus
    });
  });

  // Admin Manual Feed Refresh
  app.post(
    '/api/admin/alerts/refresh',
    requireAdminAuth,
    createRateLimiter(12, 60_000),
    async (_req: Request, res: Response) => {
      const syncStatus = await runFeedSync();
      const store = readStore();
      res.json({
        syncStatus,
        pendingCount: store.customAlerts.filter((a) => a.verificationStatus === 'pending_review').length
      });
    }
  );

  // Admin Create Advisory Manually
  app.post('/api/admin/alerts', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    if (!VALID_ALERT_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Please select a valid cyber alert category.' });
      return;
    }

    const severity =
      typeof body.severity === 'string' && VALID_ALERT_SEVERITIES.has(body.severity)
        ? (body.severity as 'high' | 'medium' | 'awareness')
        : 'medium';

    const originalSource = sanitizeText(body.originalSource, 140);
    const originalSourceUrl = typeof body.originalSourceUrl === 'string' ? body.originalSourceUrl.trim() : '';
    const originalTitle = sanitizeText(body.originalTitle, 220);
    const originalContent = sanitizeText(body.originalContent, 2000);

    if (!originalSource || !originalSourceUrl || !originalTitle) {
      res.status(400).json({
        error: 'Official source name, verified source URL, and original advisory title are required.'
      });
      return;
    }
    if (!isSafePublicSourceUrl(originalSourceUrl)) {
      res.status(400).json({
        error: 'Original source URL must be a valid public https:// or http:// website address.'
      });
      return;
    }

    const localizedInput =
      body.localized && typeof body.localized === 'object'
        ? (body.localized as Record<string, unknown>)
        : {};
    const enSanitized = sanitizeLocalizedPayload(localizedInput.en ?? {
      reviewed: Boolean(body.enReviewed),
      title: body.titleEn || originalTitle,
      shortDescription: body.shortDescEn || originalContent || originalTitle,
      whatIsThreat: body.whatIsThreatEn,
      howToRecognize: body.howToRecognizeEn,
      whatUsersShouldDo: body.whatUsersShouldDoEn,
      neverShare: body.neverShareEn,
      recommendedSafetyActions: body.recommendedSafetyActionsEn,
      fictionalExample: body.fictionalExampleEn,
      voiceScript: body.voiceScriptEn,
      captions: body.captionsEn,
      quiz: body.quizEn
    });

    if (!enSanitized) {
      res.status(400).json({ error: 'Simplified English alert title and description are required.' });
      return;
    }

    const localized: Record<string, LocalizedAlertPayload> = {
      en: enSanitized
    };
    for (const lang of VALID_ALERT_LANGS) {
      if (lang === 'en') continue;
      if (localizedInput[lang]) {
        const parsed = sanitizeLocalizedPayload(localizedInput[lang], enSanitized);
        if (parsed) {
          localized[lang] = parsed;
        }
      }
    }

    const nowIso = new Date().toISOString();
    const approveImmediately = body.approveAndPublish === true && enSanitized.reviewed;
    const verificationStatus: ServerCyberAlertRecord['verificationStatus'] = approveImmediately
      ? 'approved'
      : 'pending_review';
    const publicationStatus: ServerCyberAlertRecord['publicationStatus'] = approveImmediately
      ? 'published'
      : 'draft';

    const relatedPage =
      typeof body.relatedPage === 'string' && VALID_RELATED_PAGES.has(body.relatedPage)
        ? body.relatedPage
        : 'cyber-safety';

    const newRecord: ServerCyberAlertRecord = {
      id: `alert-cms-${crypto.randomUUID().slice(0, 8)}`,
      category,
      severity,
      sourceId: typeof body.sourceId === 'string' ? sanitizeText(body.sourceId, 40) || 'other-official' : 'other-official',
      originalSource,
      originalSourceUrl,
      originalTitle,
      originalContent: originalContent || enSanitized.shortDescription,
      originalLanguage:
        typeof body.originalLanguage === 'string' && VALID_ALERT_LANGS.has(body.originalLanguage)
          ? body.originalLanguage
          : 'en',
      publishedDate: sanitizeText(body.publishedDate, 30) || nowIso.slice(0, 10),
      retrievedDate: nowIso,
      lastUpdatedDate: nowIso.slice(0, 10),
      verificationStatus,
      ...(approveImmediately ? { approvedBy: 'Authorized Administrator', approvedAt: nowIso } : {}),
      publicationStatus,
      relatedPage,
      auditHistory: [
        {
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: nowIso,
          actor: 'Authorized Administrator',
          action: approveImmediately ? 'approved' : 'created',
          note: approveImmediately
            ? 'Advisory added from official source, explanation reviewed, approved & published.'
            : 'Advisory added from official source into pending verification queue.'
        }
      ],
      localized
    };

    const store = readStore();
    store.customAlerts.unshift(newRecord);
    writeStore(store);

    res.status(201).json({ alert: newRecord });
  });

  // Admin Edit Advisory / Translations (Custom OR Built-in Seed Override)
  app.put('/api/admin/alerts/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 80);
    if (!id) {
      res.status(400).json({ error: 'Invalid alert ID.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const store = readStore();
    const nowIso = new Date().toISOString();
    const customIdx = store.customAlerts.findIndex((a) => a.id === id);

    if (customIdx >= 0) {
      const existing = store.customAlerts[customIdx];
      const nextSourceUrl =
        typeof body.originalSourceUrl === 'string' && body.originalSourceUrl.trim()
          ? body.originalSourceUrl.trim()
          : existing.originalSourceUrl;
      if (!isSafePublicSourceUrl(nextSourceUrl)) {
        res.status(400).json({ error: 'Original source URL must be a valid public HTTP(S) URL.' });
        return;
      }

      const category =
        typeof body.category === 'string' && VALID_ALERT_CATEGORIES.has(body.category)
          ? body.category
          : existing.category;
      const severity =
        typeof body.severity === 'string' && VALID_ALERT_SEVERITIES.has(body.severity)
          ? (body.severity as 'high' | 'medium' | 'awareness')
          : existing.severity;

      const localizedInput =
        body.localized && typeof body.localized === 'object'
          ? (body.localized as Record<string, unknown>)
          : {};

      const nextLocalized: Record<string, LocalizedAlertPayload> = { ...existing.localized };
      const enUpdated = sanitizeLocalizedPayload(localizedInput.en, existing.localized.en);
      if (enUpdated) nextLocalized.en = enUpdated;

      for (const lang of VALID_ALERT_LANGS) {
        if (lang === 'en') continue;
        if (localizedInput[lang]) {
          const updatedLoc = sanitizeLocalizedPayload(
            localizedInput[lang],
            existing.localized[lang] ?? nextLocalized.en
          );
          if (updatedLoc) nextLocalized[lang] = updatedLoc;
        }
      }

      const updated: ServerCyberAlertRecord = {
        ...existing,
        category,
        severity,
        originalSource: sanitizeText(body.originalSource, 140) || existing.originalSource,
        originalSourceUrl: nextSourceUrl,
        originalTitle: sanitizeText(body.originalTitle, 220) || existing.originalTitle,
        originalContent: sanitizeText(body.originalContent, 2000) || existing.originalContent,
        publishedDate: sanitizeText(body.publishedDate, 30) || existing.publishedDate,
        relatedPage:
          typeof body.relatedPage === 'string' && VALID_RELATED_PAGES.has(body.relatedPage)
            ? body.relatedPage
            : existing.relatedPage,
        lastUpdatedDate: nowIso.slice(0, 10),
        localized: nextLocalized,
        auditHistory: [
          {
            id: `aud-${crypto.randomUUID().slice(0, 8)}`,
            timestamp: nowIso,
            actor: 'Authorized Administrator',
            action: 'edited',
            note: sanitizeText(body.auditNote, 240) || 'Updated simplified explanation or translations.'
          },
          ...(existing.auditHistory ?? [])
        ].slice(0, 40)
      };

      store.customAlerts[customIdx] = updated;
      writeStore(store);
      res.json({ alert: updated });
      return;
    }

    // Override on Built-In Verified Seed Alert
    const prevOv = store.builtInOverrides[id] ?? {};
    const localizedInput =
      body.localized && typeof body.localized === 'object'
        ? (body.localized as Record<string, unknown>)
        : {};
    const nextLocalized: Record<string, LocalizedAlertPayload> = {
      ...(prevOv.localized ?? {})
    };
    for (const lang of VALID_ALERT_LANGS) {
      if (localizedInput[lang]) {
        const parsed = sanitizeLocalizedPayload(localizedInput[lang], prevOv.localized?.[lang]);
        if (parsed) nextLocalized[lang] = parsed;
      }
    }

    const nextOverride: Partial<ServerCyberAlertRecord> = {
      ...prevOv,
      ...(typeof body.category === 'string' && VALID_ALERT_CATEGORIES.has(body.category)
        ? { category: body.category }
        : {}),
      ...(typeof body.severity === 'string' && VALID_ALERT_SEVERITIES.has(body.severity)
        ? { severity: body.severity as 'high' | 'medium' | 'awareness' }
        : {}),
      lastUpdatedDate: nowIso.slice(0, 10),
      localized: nextLocalized,
      auditHistory: [
        {
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: nowIso,
          actor: 'Authorized Administrator',
          action: 'edited',
          note: sanitizeText(body.auditNote, 240) || 'Updated explanation or regional translations.'
        },
        ...(prevOv.auditHistory ?? [])
      ].slice(0, 40)
    };

    store.builtInOverrides[id] = nextOverride;
    writeStore(store);
    res.json({ overrideId: id, override: nextOverride });
  });

  // Admin Verification / Approval / Publish / Withdraw Workflow
  app.patch('/api/admin/alerts/:id/review', requireAdminAuth, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 80);
    const body = req.body as { action?: unknown; note?: unknown };
    const action = typeof body.action === 'string' ? body.action.trim() : '';
    const note = sanitizeText(body.note, 260);
    const nowIso = new Date().toISOString();

    if (!['approve_publish', 'approve_draft', 'reject', 'withdraw', 'pending_review'].includes(action)) {
      res.status(400).json({ error: 'Invalid review workflow action.' });
      return;
    }

    const store = readStore();
    const customIdx = store.customAlerts.findIndex((a) => a.id === id);

    if (customIdx >= 0) {
      const existing = store.customAlerts[customIdx];
      if (action === 'approve_publish') {
        const en = existing.localized.en;
        if (!en || !en.title || !en.shortDescription || !en.reviewed) {
          res.status(400).json({
            error:
              'Mark the English simplified explanation as reviewed for accuracy before approving & publishing.'
          });
          return;
        }
      }

      let verificationStatus = existing.verificationStatus;
      let publicationStatus = existing.publicationStatus;
      let auditAction = 'edited';

      if (action === 'approve_publish') {
        verificationStatus = 'approved';
        publicationStatus = 'published';
        auditAction = 'approved';
      } else if (action === 'approve_draft') {
        verificationStatus = 'approved';
        publicationStatus = 'draft';
        auditAction = 'approved';
      } else if (action === 'reject') {
        verificationStatus = 'rejected';
        publicationStatus = 'withdrawn';
        auditAction = 'rejected';
      } else if (action === 'withdraw') {
        publicationStatus = 'withdrawn';
        auditAction = 'withdrawn';
      } else if (action === 'pending_review') {
        verificationStatus = 'pending_review';
        publicationStatus = 'draft';
        auditAction = 'restored';
      }

      const updated: ServerCyberAlertRecord = {
        ...existing,
        verificationStatus,
        publicationStatus,
        ...(verificationStatus === 'approved'
          ? { approvedBy: 'Authorized Administrator', approvedAt: nowIso }
          : {}),
        lastUpdatedDate: nowIso.slice(0, 10),
        auditHistory: [
          {
            id: `aud-${crypto.randomUUID().slice(0, 8)}`,
            timestamp: nowIso,
            actor: 'Authorized Administrator',
            action: auditAction,
            note: note || `Workflow status changed via action: ${action}.`
          },
          ...(existing.auditHistory ?? [])
        ].slice(0, 40)
      };

      store.customAlerts[customIdx] = updated;
      writeStore(store);
      res.json({ alert: updated });
      return;
    }

    // Built-in alert workflow override
    const prev = store.builtInOverrides[id] ?? {};
    let verificationStatus: ServerCyberAlertRecord['verificationStatus'] = 'approved';
    let publicationStatus: ServerCyberAlertRecord['publicationStatus'] = 'published';
    let auditAction = 'published';

    if (action === 'withdraw' || action === 'reject') {
      publicationStatus = 'withdrawn';
      verificationStatus = action === 'reject' ? 'rejected' : 'approved';
      auditAction = action === 'reject' ? 'rejected' : 'withdrawn';
    } else if (action === 'approve_draft') {
      publicationStatus = 'draft';
      auditAction = 'edited';
    } else if (action === 'pending_review') {
      verificationStatus = 'pending_review';
      publicationStatus = 'draft';
      auditAction = 'restored';
    }

    store.builtInOverrides[id] = {
      ...prev,
      verificationStatus,
      publicationStatus,
      lastUpdatedDate: nowIso.slice(0, 10),
      auditHistory: [
        {
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          timestamp: nowIso,
          actor: 'Authorized Administrator',
          action: auditAction,
          note: note || `Built-in advisory workflow changed via ${action}.`
        },
        ...(prev.auditHistory ?? [])
      ].slice(0, 40)
    };
    writeStore(store);
    res.json({ overrideId: id, override: store.builtInOverrides[id] });
  });

  // Periodic background feed check every 60 minutes (never blocks server startup)
  const initialTimer = setTimeout(() => {
    void runFeedSync().catch(() => {
      // Logged in syncStatus.sources safely
    });
  }, 4000);
  initialTimer.unref();

  const periodicTimer = setInterval(() => {
    void runFeedSync().catch(() => {
      // Logged in syncStatus.sources safely
    });
  }, 60 * 60 * 1000);
  periodicTimer.unref();
}

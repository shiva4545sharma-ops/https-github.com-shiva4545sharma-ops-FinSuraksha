import type { PageId } from './navigation';
import type { VideoLanguageCode } from './videoLearning';

export const ALERT_LANGUAGES: readonly VideoLanguageCode[] = [
  'en',
  'hi',
  'kn',
  'te',
  'ta',
  'ml'
] as const;

export const ALERT_CATEGORIES = [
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
] as const;

export type AlertCategoryId = (typeof ALERT_CATEGORIES)[number];

export type AlertSeverity = 'high' | 'medium' | 'awareness';

export type AlertVerificationStatus = 'pending_review' | 'approved' | 'rejected';

export type AlertPublicationStatus = 'published' | 'draft' | 'withdrawn';

export type TrustedSourceId = 'cert-in' | 'rbi' | 'npci' | 'cybercrime-portal' | 'mha';

export interface AlertQuizQuestion {
  q: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface AlertLocalizedContent {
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
  quiz: AlertQuizQuestion[];
}

export interface AlertAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action:
    | 'collected'
    | 'created'
    | 'edited'
    | 'translation_reviewed'
    | 'approved'
    | 'rejected'
    | 'published'
    | 'withdrawn'
    | 'restored';
  note: string;
}

export interface CyberAlertRecord {
  id: string;
  category: AlertCategoryId;
  severity: AlertSeverity;
  sourceId: TrustedSourceId | 'other-official';
  originalSource: string;
  originalSourceUrl: string;
  originalTitle: string;
  originalContent: string;
  originalLanguage: VideoLanguageCode;
  publishedDate: string;
  retrievedDate: string;
  lastUpdatedDate?: string;
  verificationStatus: AlertVerificationStatus;
  approvedBy?: string;
  approvedAt?: string;
  publicationStatus: AlertPublicationStatus;
  relatedPage: PageId;
  isBuiltInSeed?: boolean;
  auditHistory: AlertAuditEntry[];
  localized: Partial<Record<VideoLanguageCode, AlertLocalizedContent>>;
}

export interface SourceSyncRecord {
  sourceId: TrustedSourceId;
  sourceName: string;
  officialWebsite: string;
  feedUrl: string;
  status: 'ok' | 'source-unavailable' | 'manual-verification-pending';
  lastCheckedAt: string | null;
  lastSuccessfulUpdateAt: string | null;
  lastItemsCollected: number;
  errorMessage?: string;
}

export interface AlertSyncStatus {
  updateMode: 'periodic';
  periodicIntervalMinutes: number;
  lastCheckedAt: string | null;
  lastSuccessfulUpdateAt: string | null;
  sources: SourceSyncRecord[];
}

export interface AlertFeedResponse {
  alerts: CyberAlertRecord[];
  builtInOverrides: Record<string, Partial<CyberAlertRecord>>;
  syncStatus: AlertSyncStatus;
}

export interface CategoryGuideLocalized {
  summary: string;
  safetyTip: string;
}

export type AlertCategoryGuideMap = Record<
  AlertCategoryId,
  Record<VideoLanguageCode, CategoryGuideLocalized>
>;

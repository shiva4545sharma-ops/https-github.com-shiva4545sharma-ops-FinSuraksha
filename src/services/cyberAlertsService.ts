import { CYBER_ALERTS_SEED } from '../data/cyberAlertsSeed';
import {
  ALERT_LANGUAGES,
  type AlertFeedResponse,
  type AlertLocalizedContent,
  type AlertSeverity,
  type AlertSyncStatus,
  type CyberAlertRecord
} from '../types/cyberAlerts';
import type { VideoLanguageCode } from '../types/videoLearning';

export const DEFAULT_ALERT_SYNC_STATUS: AlertSyncStatus = {
  updateMode: 'periodic',
  periodicIntervalMinutes: 60,
  lastCheckedAt: null,
  lastSuccessfulUpdateAt: null,
  sources: []
};

export function isValidHttpAdvisoryUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getReviewedLanguages(alert: CyberAlertRecord): VideoLanguageCode[] {
  return ALERT_LANGUAGES.filter((code) => Boolean(alert.localized[code]?.reviewed));
}

export function getAlertLocalizedContent(
  alert: CyberAlertRecord,
  selectedLang: string
): {
  content: AlertLocalizedContent;
  displayedLanguage: VideoLanguageCode;
  isFallback: boolean;
  reviewedLanguages: VideoLanguageCode[];
} {
  const reviewedLanguages = getReviewedLanguages(alert);
  const candidateCode = ALERT_LANGUAGES.includes(selectedLang as VideoLanguageCode)
    ? (selectedLang as VideoLanguageCode)
    : alert.originalLanguage;

  const selectedEntry = alert.localized[candidateCode];
  if (selectedEntry && selectedEntry.reviewed) {
    return {
      content: selectedEntry,
      displayedLanguage: candidateCode,
      isFallback: false,
      reviewedLanguages
    };
  }

  // Fallback safely to original source language or English—never display unreviewed text pretending it is translated
  const origEntry = alert.localized[alert.originalLanguage];
  if (origEntry) {
    return {
      content: origEntry,
      displayedLanguage: alert.originalLanguage,
      isFallback: candidateCode !== alert.originalLanguage,
      reviewedLanguages
    };
  }

  const enEntry = alert.localized.en;
  if (enEntry) {
    return {
      content: enEntry,
      displayedLanguage: 'en',
      isFallback: candidateCode !== 'en',
      reviewedLanguages
    };
  }

  const firstKey = (Object.keys(alert.localized)[0] as VideoLanguageCode | undefined) ?? 'en';
  const fallbackObj = alert.localized[firstKey]!;
  return {
    content: fallbackObj,
    displayedLanguage: firstKey,
    isFallback: candidateCode !== firstKey,
    reviewedLanguages
  };
}

const SEVERITY_WEIGHT: Record<AlertSeverity, number> = {
  high: 0,
  medium: 1,
  awareness: 2
};

export function mergeAlertsCatalog(
  feed: AlertFeedResponse | null,
  includeUnpublished = false
): CyberAlertRecord[] {
  const overrides = feed?.builtInOverrides ?? {};
  const mergedSeeds = CYBER_ALERTS_SEED.map((seed) => {
    const ov = overrides[seed.id];
    if (!ov) return seed;

    const mergedLocalized = { ...seed.localized };
    if (ov.localized) {
      for (const [lang, locVal] of Object.entries(ov.localized)) {
        if (locVal) {
          mergedLocalized[lang as VideoLanguageCode] = locVal;
        }
      }
    }

    return {
      ...seed,
      ...ov,
      auditHistory:
        Array.isArray(ov.auditHistory) && ov.auditHistory.length > 0
          ? [...ov.auditHistory, ...seed.auditHistory]
          : seed.auditHistory,
      localized: mergedLocalized
    };
  });

  const combined = [...(feed?.alerts ?? []), ...mergedSeeds];
  const filtered = includeUnpublished
    ? combined
    : combined.filter(
        (a) => a.verificationStatus === 'approved' && a.publicationStatus === 'published'
      );

  return filtered.sort((a, b) => {
    const sevDiff = SEVERITY_WEIGHT[a.severity] - SEVERITY_WEIGHT[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return b.publishedDate.localeCompare(a.publishedDate);
  });
}

export async function fetchPublicAlerts(): Promise<AlertFeedResponse> {
  const res = await fetch('/api/alerts');
  if (!res.ok) {
    throw new Error('Could not load verified cyber safety alerts.');
  }
  return (await res.json()) as AlertFeedResponse;
}

export async function fetchAdminAlerts(token: string): Promise<AlertFeedResponse> {
  const res = await fetch('/api/admin/alerts', {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = (await res.json()) as AlertFeedResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load admin alert queue.');
  }
  return data;
}

export async function refreshAdminAlertFeeds(
  token: string
): Promise<{ syncStatus: AlertSyncStatus; pendingCount: number }> {
  const res = await fetch('/api/admin/alerts/refresh', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = (await res.json()) as {
    syncStatus?: AlertSyncStatus;
    pendingCount?: number;
    error?: string;
  };
  if (!res.ok || !data.syncStatus) {
    throw new Error(data.error || 'Could not refresh official sources.');
  }
  return { syncStatus: data.syncStatus, pendingCount: data.pendingCount ?? 0 };
}

export interface SaveAdminAlertPayload {
  category: string;
  severity: AlertSeverity;
  sourceId?: string;
  originalSource: string;
  originalSourceUrl: string;
  originalTitle: string;
  originalContent: string;
  originalLanguage?: VideoLanguageCode;
  publishedDate?: string;
  relatedPage?: string;
  approveAndPublish?: boolean;
  auditNote?: string;
  localized: Partial<Record<VideoLanguageCode, Partial<AlertLocalizedContent>>>;
}

export async function createAdminAlert(
  token: string,
  payload: SaveAdminAlertPayload
): Promise<CyberAlertRecord> {
  const res = await fetch('/api/admin/alerts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = (await res.json()) as { alert?: CyberAlertRecord; error?: string };
  if (!res.ok || !data.alert) {
    throw new Error(data.error || 'Could not create advisory.');
  }
  return data.alert;
}

export async function updateAdminAlert(
  token: string,
  id: string,
  payload: Partial<SaveAdminAlertPayload>
): Promise<void> {
  const res = await fetch(`/api/admin/alerts/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = (await res.json()) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not update advisory.');
  }
}

export async function reviewAdminAlert(
  token: string,
  id: string,
  action: 'approve_publish' | 'approve_draft' | 'reject' | 'withdraw' | 'pending_review',
  note?: string
): Promise<void> {
  const res = await fetch(`/api/admin/alerts/${encodeURIComponent(id)}/review`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ action, note })
  });
  const data = (await res.json()) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not update verification status.');
  }
}

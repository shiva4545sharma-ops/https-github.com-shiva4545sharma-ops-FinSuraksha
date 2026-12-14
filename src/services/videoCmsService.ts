import type {
  DifficultyLevel,
  LocalizedLessonContent,
  PublishStatus,
  VideoCatalogEntry,
  VideoCategoryId,
  VideoLanguageCode
} from '../types/videoLearning';

export interface AdminStatusResponse {
  isConfigured: boolean;
  canClaimFirstRun: boolean;
  mode: 'env' | 'local-setup' | 'unclaimed';
}

export interface BuiltInVideoOverride {
  status?: PublishStatus;
  category?: VideoCategoryId;
  difficulty?: DifficultyLevel;
  isBeginnerRecommended?: boolean;
  duration?: string;
  originalLanguage?: VideoLanguageCode;
  supportedExplanationLanguages?: VideoLanguageCode[];
  officialSubtitlesLanguages?: VideoLanguageCode[];
  localized?: Partial<Record<VideoLanguageCode, Partial<LocalizedLessonContent>>>;
  updatedAt?: string;
}

export interface CmsFeedResponse {
  customEntries: VideoCatalogEntry[];
  builtInOverrides: Record<string, BuiltInVideoOverride>;
}

export interface SaveCmsVideoPayload {
  title: string;
  shortDesc: string;
  category: VideoCategoryId;
  youtubeInput?: string;
  duration: string;
  difficulty: DifficultyLevel;
  isBeginnerRecommended: boolean;
  sourceName: string;
  sourceUrl: string;
  originalLanguage: VideoLanguageCode;
  supportedExplanationLanguages: VideoLanguageCode[];
  officialSubtitlesLanguages: VideoLanguageCode[];
  status: PublishStatus;
  narrationScript: string;
  captionsText: string;
  transcript: string;
  localized?: Partial<Record<VideoLanguageCode, Partial<LocalizedLessonContent>>>;
}

export function mergeVideoCatalog(
  builtIn: VideoCatalogEntry[],
  feed: CmsFeedResponse,
  includeDrafts = false
): VideoCatalogEntry[] {
  const mergedBuiltIn = builtIn
    .map((entry) => {
      const ov = feed.builtInOverrides[entry.id];
      if (!ov) return entry;

      const mergedLocalized = { ...entry.localized };
      if (ov.localized) {
        for (const [langKey, langPatch] of Object.entries(ov.localized)) {
          const code = langKey as VideoLanguageCode;
          const base = mergedLocalized[code] ?? mergedLocalized.en;
          mergedLocalized[code] = {
            ...base,
            ...langPatch,
            captions:
              Array.isArray(langPatch?.captions) && langPatch.captions.length > 0
                ? langPatch.captions
                : base.captions,
            quiz:
              Array.isArray(langPatch?.quiz) && langPatch.quiz.length > 0
                ? langPatch.quiz
                : base.quiz
          };
        }
      }

      return {
        ...entry,
        ...(ov.status ? { status: ov.status } : {}),
        ...(ov.category ? { category: ov.category } : {}),
        ...(ov.difficulty ? { difficulty: ov.difficulty } : {}),
        ...(typeof ov.isBeginnerRecommended === 'boolean'
          ? { isBeginnerRecommended: ov.isBeginnerRecommended }
          : {}),
        ...(ov.duration ? { duration: ov.duration } : {}),
        ...(ov.originalLanguage ? { originalLanguage: ov.originalLanguage } : {}),
        ...(ov.supportedExplanationLanguages
          ? { supportedExplanationLanguages: ov.supportedExplanationLanguages }
          : {}),
        ...(ov.officialSubtitlesLanguages
          ? { officialSubtitlesLanguages: ov.officialSubtitlesLanguages }
          : {}),
        ...(ov.updatedAt ? { updatedAt: ov.updatedAt } : {}),
        localized: mergedLocalized
      };
    })
    .filter((item) => includeDrafts || item.status === 'published');

  const customList = (feed.customEntries ?? []).filter(
    (item) => includeDrafts || item.status === 'published'
  );

  return [...customList, ...mergedBuiltIn];
}

export async function fetchPublicVideos(): Promise<CmsFeedResponse> {
  const res = await fetch('/api/videos');
  if (!res.ok) {
    throw new Error('Could not load updated video library.');
  }
  return (await res.json()) as CmsFeedResponse;
}

export async function fetchAdminStatus(): Promise<AdminStatusResponse> {
  const res = await fetch('/api/admin/status');
  if (!res.ok) {
    throw new Error('Could not check admin status.');
  }
  return (await res.json()) as AdminStatusResponse;
}

export async function setupFirstRunAdmin(
  passcode: string
): Promise<{ token: string; expiresAt: number }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode })
  });
  const data = (await res.json()) as { token?: string; expiresAt?: number; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Could not complete admin setup.');
  }
  return { token: data.token, expiresAt: data.expiresAt ?? Date.now() + 3600_000 };
}

export async function loginAdmin(
  passcode: string
): Promise<{ token: string; expiresAt: number }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode })
  });
  const data = (await res.json()) as { token?: string; expiresAt?: number; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Admin sign-in failed.');
  }
  return { token: data.token, expiresAt: data.expiresAt ?? Date.now() + 3600_000 };
}

export async function logoutAdmin(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
}

export async function fetchAdminVideos(token: string): Promise<CmsFeedResponse> {
  const res = await fetch('/api/admin/videos', {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = (await res.json()) as CmsFeedResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load admin video catalog.');
  }
  return data;
}

export async function createAdminVideo(
  token: string,
  payload: SaveCmsVideoPayload
): Promise<VideoCatalogEntry> {
  const res = await fetch('/api/admin/videos', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = (await res.json()) as { entry?: VideoCatalogEntry; error?: string };
  if (!res.ok || !data.entry) {
    throw new Error(data.error || 'Failed to save video entry.');
  }
  return data.entry;
}

export async function updateAdminVideo(
  token: string,
  id: string,
  payload: Partial<SaveCmsVideoPayload>
): Promise<void> {
  const res = await fetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  const data = (await res.json()) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update video entry.');
  }
}

export async function setAdminVideoPublishStatus(
  token: string,
  id: string,
  status: PublishStatus
): Promise<void> {
  const res = await fetch(`/api/admin/videos/${encodeURIComponent(id)}/publish`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
  const data = (await res.json()) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update publish status.');
  }
}

export async function deleteAdminVideo(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/videos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = (await res.json()) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to delete video entry.');
  }
}

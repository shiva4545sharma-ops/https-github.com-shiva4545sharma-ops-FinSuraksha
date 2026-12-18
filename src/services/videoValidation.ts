const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com'
]);

/**
 * Extracts and strictly validates an 11-character YouTube video ID from a bare ID or approved YouTube URL.
 * Rejects javascript:, data:, arbitrary domains, HTML tags, and malformed paths.
 */
export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 300) return null;
  if (/[<>"'`\s]/.test(trimmed) && !trimmed.startsWith('http')) {
    return null;
  }

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  let candidate: string | null = null;
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    candidate = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? null;
  } else if (parsed.pathname === '/watch') {
    candidate = parsed.searchParams.get('v');
  } else if (parsed.pathname.startsWith('/embed/')) {
    candidate = parsed.pathname.slice('/embed/'.length).split('/')[0] ?? null;
  } else if (parsed.pathname.startsWith('/shorts/')) {
    candidate = parsed.pathname.slice('/shorts/'.length).split('/')[0] ?? null;
  }

  if (candidate && YOUTUBE_ID_REGEX.test(candidate)) {
    return candidate;
  }
  return null;
}

export function buildSafeYouTubeEmbedUrl(videoId: string, hl = 'en'): string | null {
  const cleanId = extractYouTubeId(videoId);
  if (!cleanId) return null;
  const safeHl = /^[a-z]{2,3}$/i.test(hl) ? hl.toLowerCase() : 'en';
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    hl: safeHl
  });
  return `https://www.youtube-nocookie.com/embed/${cleanId}?${params.toString()}`;
}

export function buildSafeYouTubeWatchUrl(videoId: string): string | null {
  const cleanId = extractYouTubeId(videoId);
  if (!cleanId) return null;
  return `https://www.youtube.com/watch?v=${cleanId}`;
}

export function buildSafeYouTubeThumbnailUrl(videoId: string): string | null {
  const cleanId = extractYouTubeId(videoId);
  if (!cleanId) return null;
  return `https://i.ytimg.com/vi/${cleanId}/hqdefault.jpg`;
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizePlainText(input: string, maxLen = 4000): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

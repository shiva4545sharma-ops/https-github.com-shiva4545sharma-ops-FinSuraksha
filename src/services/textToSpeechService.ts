import { audioPlayerService, type AudioSpeed } from './audioPlayerService';
import { getLanguageProfile, getSpeechLocale } from './languageService';

export interface SpeakOptions {
  text: string;
  languageCode: string;
  speed?: AudioSpeed;
  activeId?: string;
  onEnded?: () => void;
}

export interface SpeakResult {
  ok: boolean;
  provider?: 'cloud' | 'browser';
  voiceLang?: string;
  fallbackUsed?: boolean;
  errorMessage?: string;
}

/**
 * Related same-script voice fallbacks when a device/browser lacks a dedicated
 * system voice for an Eighth Schedule language (for example Dogri/Bodo -> Hindi).
 */
const RELATED_VOICE_FALLBACKS: Record<string, string[]> = {
  doi: ['hi-IN', 'hi'],
  brx: ['hi-IN', 'hi'],
  mai: ['hi-IN', 'hi'],
  kok: ['hi-IN', 'mr-IN', 'hi'],
  sa: ['hi-IN', 'hi'],
  ne: ['hi-IN', 'ne-NP', 'hi'],
  ks: ['ur-IN', 'ur-PK', 'ur', 'hi-IN'],
  sd: ['ur-IN', 'ur-PK', 'ur', 'hi-IN'],
  as: ['bn-IN', 'bn-BD', 'bn', 'hi-IN'],
  mni: ['bn-IN', 'en-IN', 'hi-IN'],
  sat: ['hi-IN', 'bn-IN', 'en-IN'],
  or: ['or-IN', 'hi-IN', 'bn-IN'],
  pa: ['pa-IN', 'hi-IN'],
  gu: ['gu-IN', 'hi-IN'],
  mr: ['mr-IN', 'hi-IN'],
  bn: ['bn-IN', 'bn-BD', 'hi-IN'],
  ta: ['ta-IN', 'ta-LK', 'en-IN'],
  te: ['te-IN', 'en-IN'],
  kn: ['kn-IN', 'en-IN'],
  ml: ['ml-IN', 'en-IN'],
  hi: ['hi-IN', 'en-IN'],
  ur: ['ur-IN', 'ur-PK', 'hi-IN'],
  en: ['en-IN', 'en-GB', 'en-US']
};

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

/**
 * Chrome on Android and desktop often returns [] from speechSynthesis.getVoices()
 * on the first call until the async 'voiceschanged' event fires.
 */
async function waitForBrowserVoices(timeoutMs = 1200): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const initial = window.speechSynthesis.getVoices();
  if (Array.isArray(initial) && initial.length > 0) {
    return initial;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', onChanged);
      window.clearTimeout(timer);
      const list = window.speechSynthesis.getVoices();
      resolve(Array.isArray(list) ? list : []);
    };
    const onChanged = () => finish();
    const timer = window.setTimeout(finish, timeoutMs);
    window.speechSynthesis.addEventListener?.('voiceschanged', onChanged);
  });
}

function pickVoiceFromList(
  voices: SpeechSynthesisVoice[],
  languageCode: string
): { voice: SpeechSynthesisVoice; fallbackUsed: boolean } | null {
  if (voices.length === 0) return null;
  const targetLocale = getSpeechLocale(languageCode).toLowerCase();
  const baseLang = languageCode.toLowerCase();

  const exact = voices.find((v) => v.lang.toLowerCase() === targetLocale);
  if (exact) return { voice: exact, fallbackUsed: false };

  const prefix = voices.find(
    (v) =>
      v.lang.toLowerCase().startsWith(`${baseLang}-`) ||
      v.lang.toLowerCase() === baseLang
  );
  if (prefix) return { voice: prefix, fallbackUsed: false };

  const fallbacks = RELATED_VOICE_FALLBACKS[baseLang] ?? [];
  for (const fb of fallbacks) {
    const fbLower = fb.toLowerCase();
    const match = voices.find(
      (v) =>
        v.lang.toLowerCase() === fbLower ||
        v.lang.toLowerCase().startsWith(`${fbLower.split('-')[0]}-`)
    );
    if (match) return { voice: match, fallbackUsed: true };
  }

  return null;
}

/**
 * Synchronous lookup retained for existing callers.
 */
export function findMatchingBrowserVoice(languageCode: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!Array.isArray(voices) || voices.length === 0) return null;
  return pickVoiceFromList(voices, languageCode)?.voice ?? null;
}

/**
 * Splits long passages into sentence chunks so Android Chrome does not stop
 * SpeechSynthesis prematurely around 15 seconds.
 */
function splitIntoSpeechChunks(text: string, maxLen = 200): string[] {
  const sentences = text
    .split(/(?<=[.!?।॥۔])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) return [text.slice(0, maxLen)];

  const chunks: string[] = [];
  let buffer = '';
  for (const sentence of sentences) {
    if (!buffer) {
      buffer = sentence;
    } else if ((buffer + ' ' + sentence).length <= maxLen) {
      buffer += ' ' + sentence;
    } else {
      chunks.push(buffer);
      buffer = sentence;
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

export async function speakText({
  text,
  languageCode,
  speed = 'normal',
  activeId = 'default-audio',
  onEnded
}: SpeakOptions): Promise<SpeakResult> {
  const cleanText = text.trim();
  if (!cleanText) {
    return { ok: false, errorMessage: 'No text available to read aloud.' };
  }

  audioPlayerService.setLoading(activeId);

  // 1. Primary path: Cloud Multilingual TTS (/api/speech/tts)
  try {
    const response = await fetch('/api/speech/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleanText.slice(0, 1800),
        languageCode,
        speed
      })
    });

    const ct = response.headers.get('content-type') || '';
    if (response.ok && ct.includes('application/json')) {
      const data = (await response.json()) as {
        audioBase64?: string;
        mimeType?: string;
      };
      if (data.audioBase64) {
        const blobUrl = base64ToBlobUrl(
          data.audioBase64,
          data.mimeType || 'audio/wav'
        );
        await audioPlayerService.playBlobUrl(blobUrl, activeId, speed, onEnded);
        return { ok: true, provider: 'cloud', voiceLang: getSpeechLocale(languageCode) };
      }
    }
  } catch {
    // Proceed to browser SpeechSynthesis fallback with voice loading wait
  }

  // 2. Fallback path: Browser SpeechSynthesis with async voice discovery & chunking
  const voices = await waitForBrowserVoices(1200);
  const picked = pickVoiceFromList(voices, languageCode);

  if (picked && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const chunks = splitIntoSpeechChunks(cleanText);
    const playChunk = (idx: number) => {
      const utterance = new SpeechSynthesisUtterance(chunks[idx]);
      utterance.voice = picked.voice;
      utterance.lang = picked.voice.lang;
      const isLast = idx === chunks.length - 1;
      audioPlayerService.playSpeechUtterance(
        utterance,
        activeId,
        speed,
        isLast ? onEnded : () => playChunk(idx + 1)
      );
    };
    playChunk(0);
    return {
      ok: true,
      provider: 'browser',
      voiceLang: picked.voice.lang,
      fallbackUsed: picked.fallbackUsed
    };
  }

  // 3. Final honest fallback message (also offer a default device voice check note)
  const profile = getLanguageProfile(languageCode);
  const errorMessage =
    voices.length === 0
      ? `Audio playback is unavailable in this browser for ${profile.englishName} (${profile.nativeName}). You can read the step-by-step text or use the Text Chat Assistant below.`
      : `No ${profile.englishName} (${profile.nativeName}) voice is installed on this device and Cloud Voice is currently offline. Please use the Text Chat Assistant or try on Chrome/Android with Indian language voices enabled.`;
  audioPlayerService.setError(activeId, errorMessage);
  return { ok: false, errorMessage };
}

export function stopSpeaking() {
  audioPlayerService.stop();
}

export function pauseSpeaking() {
  audioPlayerService.pause();
}

export function resumeSpeaking() {
  audioPlayerService.resume();
}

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
  errorMessage?: string;
}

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
 * Checks whether the current browser/device exposes a genuine voice for the selected language.
 * Prevents silently falling back to an English voice when Kannada, Hindi, Telugu, Tamil, or Malayalam is selected.
 */
export function findMatchingBrowserVoice(languageCode: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }

  const voices = window.speechSynthesis.getVoices();
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const targetLocale = getSpeechLocale(languageCode).toLowerCase();
  const baseLang = languageCode.toLowerCase();

  const exactMatch = voices.find((v) => v.lang.toLowerCase() === targetLocale);
  if (exactMatch) return exactMatch;

  const prefixMatch = voices.find(
    (v) =>
      v.lang.toLowerCase().startsWith(`${baseLang}-`) ||
      v.lang.toLowerCase() === baseLang
  );
  return prefixMatch ?? null;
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

    if (response.ok) {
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
        return { ok: true, provider: 'cloud' };
      }
    }
  } catch {
    // Proceed to verified native browser voice fallback check
  }

  // 2. Fallback path: Browser SpeechSynthesis ONLY if a matching regional voice exists
  const matchingVoice = findMatchingBrowserVoice(languageCode);
  if (matchingVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.voice = matchingVoice;
    utterance.lang = matchingVoice.lang;
    audioPlayerService.playSpeechUtterance(utterance, activeId, speed, onEnded);
    return { ok: true, provider: 'browser' };
  }

  // 3. Never silently speak English for a regional language
  const profile = getLanguageProfile(languageCode);
  const errorMessage = `Voice output for ${profile.englishName} (${profile.nativeName}) is unavailable because Cloud TTS is offline and this device does not have a ${profile.englishName} system voice installed.`;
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

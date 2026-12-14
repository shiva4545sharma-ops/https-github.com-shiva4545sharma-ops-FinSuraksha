import { SUPPORTED_LANGUAGES, type LanguageCode, type LanguageOption } from '../i18n';

export interface SpeechLanguageProfile extends LanguageOption {
  bcp47: string;
  isRtl: boolean;
  isPrimaryVoice: boolean;
}

const BCP47_MAP: Record<LanguageCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  ml: 'ml-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  bn: 'bn-IN',
  pa: 'pa-IN',
  or: 'or-IN',
  as: 'as-IN',
  ur: 'ur-IN',
  ne: 'ne-IN',
  sa: 'sa-IN',
  mai: 'mai-IN',
  kok: 'kok-IN'
};

const PRIMARY_VOICE_CODES = new Set<LanguageCode>(['en', 'hi', 'kn', 'te', 'ta', 'ml']);

export const SPEECH_LANGUAGE_PROFILES: SpeechLanguageProfile[] = SUPPORTED_LANGUAGES.map(
  (lang) => ({
    ...lang,
    bcp47: BCP47_MAP[lang.code] ?? 'en-IN',
    isRtl: lang.code === 'ur',
    isPrimaryVoice: PRIMARY_VOICE_CODES.has(lang.code)
  })
);

export function getLanguageProfile(code: LanguageCode | string): SpeechLanguageProfile {
  return (
    SPEECH_LANGUAGE_PROFILES.find((item) => item.code === code) ??
    SPEECH_LANGUAGE_PROFILES[0]
  );
}

export function getSpeechLocale(code: LanguageCode | string): string {
  return getLanguageProfile(code).bcp47;
}

export function getPriorityAudioLanguages(): SpeechLanguageProfile[] {
  return SPEECH_LANGUAGE_PROFILES.filter((item) => item.isPrimaryVoice);
}

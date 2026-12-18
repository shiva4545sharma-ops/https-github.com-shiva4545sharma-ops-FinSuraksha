import {
  RTL_LANGUAGE_CODES,
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type LanguageOption
} from '../i18n';

export interface SpeechLanguageProfile extends LanguageOption {
  bcp47: string;
  isRtl: boolean;
  isPrimaryVoice: boolean;
}

const BCP47_MAP: Record<LanguageCode, string> = {
  en: 'en-IN',
  as: 'as-IN',
  bn: 'bn-IN',
  brx: 'brx-IN',
  doi: 'doi-IN',
  gu: 'gu-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  ks: 'ks-IN',
  kok: 'kok-IN',
  mai: 'mai-IN',
  ml: 'ml-IN',
  mni: 'mni-IN',
  mr: 'mr-IN',
  ne: 'ne-IN',
  or: 'or-IN',
  pa: 'pa-IN',
  sa: 'sa-IN',
  sat: 'sat-IN',
  sd: 'sd-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  ur: 'ur-IN'
};

export const SPEECH_LANGUAGE_PROFILES: SpeechLanguageProfile[] = SUPPORTED_LANGUAGES.map(
  (lang) => ({
    ...lang,
    bcp47: BCP47_MAP[lang.code] ?? 'en-IN',
    isRtl: RTL_LANGUAGE_CODES.has(lang.code),
    // All 22 Eighth Schedule languages + English are surfaced in voice & listen pickers
    isPrimaryVoice: true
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
  return SPEECH_LANGUAGE_PROFILES;
}

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../translations/en.json';
import hi from '../translations/hi.json';
import kn from '../translations/kn.json';
import te from '../translations/te.json';
import ta from '../translations/ta.json';
import ml from '../translations/ml.json';

export interface LanguageOption {
  code: 'en' | 'hi' | 'kn' | 'te' | 'ta' | 'ml';
  englishName: string;
  nativeName: string;
  scriptBadge: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', scriptBadge: 'EN' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', scriptBadge: 'हिं' },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', scriptBadge: 'ಕ' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', scriptBadge: 'తె' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', scriptBadge: 'த' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', scriptBadge: 'മ' }
];

export const LANGUAGE_STORAGE_KEY = 'finsuraksha_lang';

const SUPPORTED_CODES = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));

function getInitialLanguage(): string {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && SUPPORTED_CODES.has(saved as LanguageOption['code'])) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted browsers
  }
  return 'en';
}

const initialLanguage = typeof window !== 'undefined' ? getInitialLanguage() : 'en';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    kn: { translation: kn },
    te: { translation: te },
    ta: { translation: ta },
    ml: { translation: ml }
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLanguage;
}

i18n.on('languageChanged', (lng) => {
  const normalized = SUPPORTED_CODES.has(lng as LanguageOption['code']) ? lng : 'en';
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized;
  }
});

export default i18n;

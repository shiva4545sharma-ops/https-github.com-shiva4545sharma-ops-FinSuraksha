import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../translations/en.json';
import hi from '../translations/hi.json';
import kn from '../translations/kn.json';
import te from '../translations/te.json';
import ta from '../translations/ta.json';
import ml from '../translations/ml.json';
import mr from '../translations/mr.json';
import gu from '../translations/gu.json';
import bn from '../translations/bn.json';
import pa from '../translations/pa.json';
import orLang from '../translations/or.json';
import asLang from '../translations/as.json';
import ur from '../translations/ur.json';
import ne from '../translations/ne.json';
import sa from '../translations/sa.json';
import mai from '../translations/mai.json';
import kok from '../translations/kok.json';

export type LanguageCode =
  | 'en'
  | 'hi'
  | 'kn'
  | 'te'
  | 'ta'
  | 'ml'
  | 'mr'
  | 'gu'
  | 'bn'
  | 'pa'
  | 'or'
  | 'as'
  | 'ur'
  | 'ne'
  | 'sa'
  | 'mai'
  | 'kok';

export interface LanguageOption {
  code: LanguageCode;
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
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', scriptBadge: 'മ' },
  { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', scriptBadge: 'म' },
  { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', scriptBadge: 'ગુ' },
  { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', scriptBadge: 'বা' },
  { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', scriptBadge: 'ਪੰ' },
  { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', scriptBadge: 'ଓ' },
  { code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', scriptBadge: 'অ' },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', scriptBadge: 'اُ' },
  { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', scriptBadge: 'ने' },
  { code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', scriptBadge: 'सं' },
  { code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', scriptBadge: 'मै' },
  { code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', scriptBadge: 'कों' }
];

export const LANGUAGE_STORAGE_KEY = 'finsuraksha_lang';

const SUPPORTED_CODES = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));

function getInitialLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && SUPPORTED_CODES.has(saved as LanguageCode)) {
      return saved as LanguageCode;
    }
  } catch {
    // Ignore storage access errors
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
    ml: { translation: ml },
    mr: { translation: mr },
    gu: { translation: gu },
    bn: { translation: bn },
    pa: { translation: pa },
    or: { translation: orLang },
    as: { translation: asLang },
    ur: { translation: ur },
    ne: { translation: ne },
    sa: { translation: sa },
    mai: { translation: mai },
    kok: { translation: kok }
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

function applyDocumentLang(code: string) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ur' ? 'rtl' : 'ltr';
}

applyDocumentLang(initialLanguage);

i18n.on('languageChanged', (lng) => {
  const normalized = SUPPORTED_CODES.has(lng as LanguageCode) ? lng : 'en';
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage errors
  }
  applyDocumentLang(normalized);
});

export default i18n;

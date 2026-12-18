import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../translations/en.json';
import asLang from '../translations/as.json';
import bn from '../translations/bn.json';
import brx from '../translations/brx.json';
import doi from '../translations/doi.json';
import gu from '../translations/gu.json';
import hi from '../translations/hi.json';
import kn from '../translations/kn.json';
import ks from '../translations/ks.json';
import kok from '../translations/kok.json';
import mai from '../translations/mai.json';
import ml from '../translations/ml.json';
import mni from '../translations/mni.json';
import mr from '../translations/mr.json';
import ne from '../translations/ne.json';
import orLang from '../translations/or.json';
import pa from '../translations/pa.json';
import sa from '../translations/sa.json';
import sat from '../translations/sat.json';
import sd from '../translations/sd.json';
import ta from '../translations/ta.json';
import te from '../translations/te.json';
import ur from '../translations/ur.json';

export type LanguageCode =
  | 'en'
  | 'as'
  | 'bn'
  | 'brx'
  | 'doi'
  | 'gu'
  | 'hi'
  | 'kn'
  | 'ks'
  | 'kok'
  | 'mai'
  | 'ml'
  | 'mni'
  | 'mr'
  | 'ne'
  | 'or'
  | 'pa'
  | 'sa'
  | 'sat'
  | 'sd'
  | 'ta'
  | 'te'
  | 'ur';

export interface LanguageOption {
  code: LanguageCode;
  englishName: string;
  nativeName: string;
  scriptBadge: string;
}

/**
 * All 22 languages in the Eighth Schedule of the Constitution of India
 * plus English (23 languages total).
 */
export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', scriptBadge: 'EN' },
  { code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', scriptBadge: 'অ' },
  { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', scriptBadge: 'বা' },
  { code: 'brx', englishName: 'Bodo', nativeName: 'बड़ो', scriptBadge: 'ब' },
  { code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी', scriptBadge: 'डो' },
  { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', scriptBadge: 'ગુ' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', scriptBadge: 'हिं' },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', scriptBadge: 'ಕ' },
  { code: 'ks', englishName: 'Kashmiri', nativeName: 'کٲشُر', scriptBadge: 'کٲ' },
  { code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', scriptBadge: 'कों' },
  { code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', scriptBadge: 'मै' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', scriptBadge: 'മ' },
  { code: 'mni', englishName: 'Manipuri (Meitei)', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', scriptBadge: 'ꯃꯩ' },
  { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', scriptBadge: 'म' },
  { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', scriptBadge: 'ने' },
  { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', scriptBadge: 'ଓ' },
  { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', scriptBadge: 'ਪੰ' },
  { code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', scriptBadge: 'सं' },
  { code: 'sat', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', scriptBadge: 'ᱥᱟ' },
  { code: 'sd', englishName: 'Sindhi', nativeName: 'سنڌي', scriptBadge: 'س' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', scriptBadge: 'த' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', scriptBadge: 'తె' },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', scriptBadge: 'اُ' }
];

export const RTL_LANGUAGE_CODES = new Set<string>(['ur', 'ks', 'sd']);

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
    as: { translation: asLang },
    bn: { translation: bn },
    brx: { translation: brx },
    doi: { translation: doi },
    gu: { translation: gu },
    hi: { translation: hi },
    kn: { translation: kn },
    ks: { translation: ks },
    kok: { translation: kok },
    mai: { translation: mai },
    ml: { translation: ml },
    mni: { translation: mni },
    mr: { translation: mr },
    ne: { translation: ne },
    or: { translation: orLang },
    pa: { translation: pa },
    sa: { translation: sa },
    sat: { translation: sat },
    sd: { translation: sd },
    ta: { translation: ta },
    te: { translation: te },
    ur: { translation: ur }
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
  document.documentElement.dir = RTL_LANGUAGE_CODES.has(code) ? 'rtl' : 'ltr';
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

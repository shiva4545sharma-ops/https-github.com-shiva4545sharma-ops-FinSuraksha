import type { PageId } from './navigation';

export type VideoLanguageCode =
  | 'en'
  | 'hi'
  | 'kn'
  | 'te'
  | 'ta'
  | 'ml'
  | 'mr'
  | 'or';

export const VIDEO_LANGUAGE_CODES: readonly VideoLanguageCode[] = [
  'en',
  'hi',
  'kn',
  'te',
  'ta',
  'ml',
  'mr',
  'or'
] as const;

export const VIDEO_CATEGORIES = [
  'banking-basics',
  'open-bank-account',
  'atm-card-safety',
  'upi-digital-payments',
  'online-banking-safety',
  'cyber-fraud-awareness',
  'financial-literacy',
  'saving-budgeting',
  'digital-skills-career',
  'government-awareness'
] as const;

export type VideoCategoryId = (typeof VIDEO_CATEGORIES)[number];

export type LessonFormat = 'video' | 'animation';
export type DifficultyLevel = 'beginner' | 'intermediate';
export type PublishStatus = 'published' | 'draft';

export type AnimationSceneId =
  | 'bank-account-works'
  | 'deposit-withdraw'
  | 'atm-transactions'
  | 'upi-payments'
  | 'suspicious-requests'
  | 'monthly-budget'
  | 'how-savings-work'
  | 'online-scams-trick'
  | 'protect-personal-info';

export interface LessonQuizQuestion {
  q: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface LocalizedLessonContent {
  title: string;
  shortDesc: string;
  narrationScript: string;
  captions: string[];
  transcript: string;
  quiz: LessonQuizQuestion[];
}

export interface VideoCatalogEntry {
  id: string;
  category: VideoCategoryId;
  format: LessonFormat;
  provider: 'youtube' | 'animation';
  youtubeVideoId?: string;
  animationSceneId?: AnimationSceneId;
  duration: string;
  difficulty: DifficultyLevel;
  isBeginnerRecommended: boolean;
  sourceName: string;
  sourceUrl: string;
  originalLanguage: VideoLanguageCode;
  supportedExplanationLanguages: VideoLanguageCode[];
  officialSubtitlesLanguages: VideoLanguageCode[];
  status: PublishStatus;
  relatedPage: PageId;
  isDemonstration?: boolean;
  isCustomCms?: boolean;
  updatedAt?: string;
  localized: Partial<Record<VideoLanguageCode, LocalizedLessonContent>> & {
    en: LocalizedLessonContent;
  };
}

export function resolveVideoLanguageCode(code: string): VideoLanguageCode {
  if ((VIDEO_LANGUAGE_CODES as readonly string[]).includes(code)) {
    return code as VideoLanguageCode;
  }
  return 'en';
}

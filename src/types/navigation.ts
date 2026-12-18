export type PageId =
  | 'home'
  | 'dashboard'
  | 'banking'
  | 'digital-payments'
  | 'financial-literacy'
  | 'cyber-safety'
  | 'learn-to-earn'
  | 'watch-and-learn'
  | 'voice-assistant'
  | 'cyber-alerts'
  | 'about';

export const PAGE_PATHS: Record<PageId, string> = {
  home: '/',
  dashboard: '/dashboard',
  banking: '/banking',
  'digital-payments': '/digital-payments',
  'financial-literacy': '/financial-literacy',
  'cyber-safety': '/cyber-safety',
  'learn-to-earn': '/learn-to-earn',
  'watch-and-learn': '/watch-and-learn',
  'voice-assistant': '/saathi',
  'cyber-alerts': '/cyber-alerts',
  about: '/about'
};

export function resolvePageFromPath(pathname: string): PageId {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const match = (Object.entries(PAGE_PATHS) as [PageId, string][]).find(
    ([, path]) => path === clean
  );
  return match ? match[0] : 'home';
}

export interface LessonItem {
  id: string;
  category: string;
  time: string;
  title: string;
  desc: string;
  points: string[];
}

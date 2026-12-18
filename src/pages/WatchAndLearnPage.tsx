import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Film,
  Headphones,
  Play,
  RotateCcw,
  Search,
  Settings2,
  Sparkles
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import {
  BUILT_IN_VIDEO_CATALOG,
  getLocalizedLessonContent
} from '../data/videoCatalog';
import {
  fetchPublicVideos,
  mergeVideoCatalog,
  type CmsFeedResponse
} from '../services/videoCmsService';
import {
  VIDEO_CATEGORIES,
  VIDEO_LANGUAGE_CODES,
  resolveVideoLanguageCode,
  type DifficultyLevel,
  type LessonFormat,
  type VideoCatalogEntry,
  type VideoCategoryId,
  type VideoLanguageCode
} from '../types/videoLearning';
import type { PageId } from '../types/navigation';
import { LessonThumbnail } from '../components/AnimatedLessonPreviewThumb';
import { VideoLessonViewer } from '../components/VideoLessonViewer';
import { VideoListenMode } from '../components/VideoListenMode';
import { AdminVideoManager } from '../components/AdminVideoManager';

interface WatchAndLearnPageProps {
  onNavigate: (page: PageId) => void;
}

export function WatchAndLearnPage({ onNavigate }: WatchAndLearnPageProps) {
  const { t } = useTranslation();
  const { currentLanguage, languages } = usePreferences();
  const { isVideoCompleted, isVideoSaved, toggleSaveVideo, videoCompletedCount } = useProgress();

  const [cmsFeed, setCmsFeed] = useState<CmsFeedResponse>({
    customEntries: [],
    builtInOverrides: {}
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | VideoCategoryId>('ALL');
  const [selectedFormat, setSelectedFormat] = useState<'ALL' | LessonFormat>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'ALL' | DifficultyLevel>('ALL');
  const [languageFilter, setLanguageFilter] = useState<'ALL' | VideoLanguageCode>('ALL');
  const [beginnerOnly, setBeginnerOnly] = useState(false);

  const [activeViewerLesson, setActiveViewerLesson] = useState<VideoCatalogEntry | null>(null);
  const [listenModeOpen, setListenModeOpen] = useState(false);
  const [listenInitialId, setListenInitialId] = useState<string | undefined>(undefined);
  const [adminOpen, setAdminOpen] = useState(false);

  const loadCatalogUpdates = useCallback(() => {
    void fetchPublicVideos()
      .then(setCmsFeed)
      .catch(() => {
        // Keep built-in curated catalog if backend is momentarily unreachable
      });
  }, []);

  useEffect(() => {
    loadCatalogUpdates();
  }, [loadCatalogUpdates]);

  const videoLangCode = resolveVideoLanguageCode(currentLanguage.code);

  const languageNames = useMemo(
    () =>
      Object.fromEntries(
        VIDEO_LANGUAGE_CODES.map((code) => {
          const match = languages.find((l) => l.code === code);
          return [code, match ? match.nativeName : code];
        })
      ) as Record<VideoLanguageCode, string>,
    [languages]
  );

  const allPublishedLessons = useMemo(
    () => mergeVideoCatalog(BUILT_IN_VIDEO_CATALOG, cmsFeed, false),
    [cmsFeed]
  );

  const relatedLabels: Record<PageId, string> = {
    home: t('nav.home'),
    dashboard: t('nav.dashboard', { defaultValue: 'My Dashboard' }),
    banking: t('nav.banking'),
    'digital-payments': t('nav.digitalPayments'),
    'financial-literacy': t('nav.financialLiteracy'),
    'cyber-safety': t('nav.cyberSafety'),
    'learn-to-earn': t('nav.learnToEarn'),
    'watch-and-learn': t('nav.watchAndLearn'),
    'cyber-alerts': t('nav.cyberAlerts'),
    about: t('nav.aboutUs'),
    'voice-assistant': t('nav.saathi')
  };

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = allPublishedLessons.filter((item) => {
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
      if (selectedFormat !== 'ALL' && item.format !== selectedFormat) return false;
      if (selectedDifficulty !== 'ALL' && item.difficulty !== selectedDifficulty) return false;
      if (beginnerOnly && (!item.isBeginnerRecommended || item.difficulty !== 'beginner')) {
        return false;
      }

      if (languageFilter !== 'ALL') {
        const matchesOriginalOrSub =
          item.originalLanguage === languageFilter ||
          item.officialSubtitlesLanguages.includes(languageFilter) ||
          item.supportedExplanationLanguages.includes(languageFilter);
        if (!matchesOriginalOrSub) return false;
      }

      if (q) {
        const loc = getLocalizedLessonContent(item, videoLangCode);
        const enLoc = item.localized.en;
        const catLabel = t(`videoCenter.categories.${item.category}`).toLowerCase();
        const haystack = [
          loc.title,
          loc.shortDesc,
          enLoc.title,
          enLoc.shortDesc,
          item.sourceName,
          catLabel
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    // Regional preference sorting: prioritize originals matching active language or animations
    return [...matches].sort((a, b) => {
      const score = (entry: VideoCatalogEntry) => {
        let s = 0;
        if (entry.originalLanguage === videoLangCode) s += 3;
        if (entry.officialSubtitlesLanguages.includes(videoLangCode)) s += 2;
        if (entry.format === 'animation') s += 1;
        return s;
      };
      return score(b) - score(a);
    });
  }, [
    allPublishedLessons,
    beginnerOnly,
    languageFilter,
    searchQuery,
    selectedCategory,
    selectedDifficulty,
    selectedFormat,
    t,
    videoLangCode
  ]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setSelectedFormat('ALL');
    setSelectedDifficulty('ALL');
    setLanguageFilter('ALL');
    setBeginnerOnly(false);
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCategory !== 'ALL' ||
    selectedFormat !== 'ALL' ||
    selectedDifficulty !== 'ALL' ||
    languageFilter !== 'ALL' ||
    beginnerOnly;

  const progressPct =
    allPublishedLessons.length > 0
      ? Math.min(100, Math.round((videoCompletedCount / allPublishedLessons.length) * 100))
      : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#164b78] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{t('common.backToHome')}</span>
      </button>

      {/* Hero Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-bold text-emerald-700">
              {t('videoCenter.kicker')}
            </p>
            <h1 className="headline-balance mt-1.5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {t('videoCenter.title')}
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600">
              {t('videoCenter.subtitle')}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setListenInitialId(filteredLessons[0]?.id ?? allPublishedLessons[0]?.id);
                setListenModeOpen(true);
              }}
              className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#164b78] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#113a5e]"
            >
              <Headphones className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t('videoCenter.listenModeBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800 transition-colors hover:border-[#164b78] hover:bg-white"
            >
              <Settings2 className="h-4 w-4 shrink-0 text-[#164b78]" aria-hidden="true" />
              <span>{t('videoCenter.manageVideosBtn')}</span>
            </button>
          </div>
        </div>

        {/* Completion Summary Bar */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-bold text-slate-800">
              {t('videoCenter.progressTitle')}
            </span>
            <span className="tabular-nums font-extrabold text-[#164b78]">
              {videoCompletedCount} {t('progress.ofLabel')} {allPublishedLessons.length}{' '}
              {t('videoCenter.lessonsCompletedLabel')} ({progressPct}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={videoCompletedCount}
            aria-valuemin={0}
            aria-valuemax={allPublishedLessons.length}
            aria-label={t('videoCenter.progressTitle')}
            className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Search & Multi-Faceted Filters */}
      <section
        aria-label={t('videoCenter.filterSectionLabel')}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-700">
              <span>{t('videoCenter.searchLabel')}</span>
              <div className="relative mt-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('videoCenter.searchPlaceholder')}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-10 text-sm text-slate-900 focus:border-[#164b78] focus:outline-none"
                />
              </div>
            </label>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700">
              <span>{t('videoCenter.formatFilterLabel')}</span>
              <select
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value as 'ALL' | LessonFormat)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
              >
                <option value="ALL">{t('videoCenter.formatAll')}</option>
                <option value="video">{t('videoCenter.formatVideo')}</option>
                <option value="animation">{t('videoCenter.formatAnimation')}</option>
              </select>
            </label>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-slate-700">
              <span>{t('videoCenter.languageFilterLabel')}</span>
              <select
                value={languageFilter}
                onChange={(e) =>
                  setLanguageFilter(e.target.value as 'ALL' | VideoLanguageCode)
                }
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
              >
                <option value="ALL">{t('videoCenter.allLanguagesOpt')}</option>
                {VIDEO_LANGUAGE_CODES.map((code) => (
                  <option key={code} value={code}>
                    {languageNames[code]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700">
              <span>{t('videoCenter.difficultyFilterLabel')}</span>
              <select
                value={selectedDifficulty}
                onChange={(e) =>
                  setSelectedDifficulty(e.target.value as 'ALL' | DifficultyLevel)
                }
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
              >
                <option value="ALL">{t('videoCenter.difficultyAll')}</option>
                <option value="beginner">{t('videoCenter.difficulty.beginner')}</option>
                <option value="intermediate">{t('videoCenter.difficulty.intermediate')}</option>
              </select>
            </label>
          </div>
        </div>

        {/* Beginner Shortcut + Result Count + Clear */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBeginnerOnly((p) => !p)}
              aria-pressed={beginnerOnly}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                beginnerOnly
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-[#164b78]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('videoCenter.beginnerOnlyBtn')}</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#164b78]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('videoCenter.resetFiltersBtn')}</span>
              </button>
            )}
          </div>

          <span className="tabular-nums text-xs font-bold text-slate-600">
            {filteredLessons.length} {t('videoCenter.resultsCountLabel')}
          </span>
        </div>

        {/* All 10 Category Filter Buttons */}
        <div
          className="flex flex-wrap gap-2 border-t border-slate-100 pt-4"
          role="group"
          aria-label={t('nav.topics')}
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            aria-pressed={selectedCategory === 'ALL'}
            className={`min-h-[38px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
              selectedCategory === 'ALL'
                ? 'bg-[#164b78] text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#164b78]'
            }`}
          >
            {t('watchAndLearn.filterAll')}
          </button>

          {VIDEO_CATEGORIES.map((catId) => (
            <button
              key={catId}
              type="button"
              onClick={() => setSelectedCategory(catId)}
              aria-pressed={selectedCategory === catId}
              className={`min-h-[38px] whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                selectedCategory === catId
                  ? 'bg-[#164b78] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#164b78]'
              }`}
            >
              {t(`videoCenter.categories.${catId}`)}
            </button>
          ))}
        </div>
      </section>

      {/* Video & Animated Lesson Cards Grid */}
      {filteredLessons.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Film className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-base font-bold text-slate-800">
            {t('videoCenter.noMatchesTitle')}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {t('videoCenter.noMatchesDesc')}
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#164b78] px-5 py-2 text-sm font-bold text-white"
          >
            {t('videoCenter.resetFiltersBtn')}
          </button>
        </div>
      ) : (
        <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredLessons.map((item) => {
            const loc = getLocalizedLessonContent(item, videoLangCode);
            const completed = isVideoCompleted(item.id);
            const origLangLabel = languageNames[item.originalLanguage] ?? item.originalLanguage;

            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-150 hover:border-[#164b78]/45 hover:shadow-md"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setActiveViewerLesson(item)}
                    className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#164b78]"
                    aria-label={`${t('videoCenter.watchLessonBtn')}: ${loc.title}`}
                  >
                    <LessonThumbnail entry={item} title={loc.title} />
                  </button>

                  <div className="p-5 pb-3">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="text-slate-600">
                        {t(`videoCenter.categories.${item.category}`)} ·{' '}
                        {item.format === 'animation'
                          ? t('videoCenter.formatAnimation')
                          : t('videoCenter.formatVideo')}{' '}
                        · {item.duration}
                      </span>

                      {completed && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>{t('progress.completedBadge')}</span>
                        </span>
                      )}
                    </div>

                    <h2 className="mt-2.5 text-lg font-extrabold leading-snug text-slate-900">
                      {loc.title}
                    </h2>

                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      {item.sourceName} · {t('videoCenter.audioInLabel', { language: origLangLabel })}
                    </p>

                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                      {loc.shortDesc}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 px-5 pt-2 pb-5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveViewerLesson(item)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#164b78] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#113a5e]"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>
                        {item.format === 'animation'
                          ? t('videoCenter.openAnimationBtn')
                          : t('videoCenter.watchLessonBtn')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleSaveVideo(item.id)}
                      title={isVideoSaved(item.id) ? 'Saved' : 'Save video'}
                      aria-label={isVideoSaved(item.id) ? `Remove saved: ${loc.title}` : `Save video: ${loc.title}`}
                      aria-pressed={isVideoSaved(item.id)}
                      className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border px-3.5 py-2 transition-colors ${
                        isVideoSaved(item.id)
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-slate-300 bg-slate-50 text-slate-600 hover:border-indigo-500 hover:text-indigo-700'
                      }`}
                    >
                      <Bookmark
                        className={`h-4 w-4 ${isVideoSaved(item.id) ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setListenInitialId(item.id);
                        setListenModeOpen(true);
                      }}
                      title={t('videoCenter.listenModeBtn')}
                      aria-label={`${t('videoCenter.listenModeBtn')}: ${loc.title}`}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[#164b78] hover:border-[#164b78] hover:bg-white"
                    >
                      <Headphones className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(item.relatedPage)}
                    className="inline-flex min-h-[32px] items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#164b78] hover:underline"
                  >
                    <span>
                      {t('videoCenter.relatedLessonLabel')}: {relatedLabels[item.relatedPage]}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        {t('videoCenter.honestLanguageDisclaimer')}
      </p>

      {/* Active Full Lesson Viewer Modal */}
      {activeViewerLesson && (
        <VideoLessonViewer
          lesson={activeViewerLesson}
          onClose={() => setActiveViewerLesson(null)}
          onNavigatePage={(page) => onNavigate(page)}
          onOpenListenMode={(lessonId) => {
            setListenInitialId(lessonId);
            setListenModeOpen(true);
          }}
        />
      )}

      {/* Dedicated Listen and Learn Video Mode */}
      {listenModeOpen && allPublishedLessons.length > 0 && (
        <VideoListenMode
          lessons={filteredLessons.length > 0 ? filteredLessons : allPublishedLessons}
          initialLessonId={listenInitialId}
          onClose={() => setListenModeOpen(false)}
          onOpenFullViewer={(lesson) => setActiveViewerLesson(lesson)}
        />
      )}

      {/* Authenticated Admin Video Management CMS */}
      {adminOpen && (
        <AdminVideoManager
          onClose={() => setAdminOpen(false)}
          onCatalogUpdated={loadCatalogUpdates}
        />
      )}
    </div>
  );
}

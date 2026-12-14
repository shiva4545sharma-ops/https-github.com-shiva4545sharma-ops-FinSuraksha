import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Volume2
} from 'lucide-react';
import { AdminAlertsManager } from '../components/AdminAlertsManager';
import { AlertDetailModal } from '../components/AlertDetailModal';
import { NeedHelpSection } from '../components/NeedHelpSection';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import { CATEGORY_SAFETY_GUIDES } from '../data/cyberAlertCategoriesInfo';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { audioPlayerService } from '../services/audioPlayerService';
import {
  DEFAULT_ALERT_SYNC_STATUS,
  fetchPublicAlerts,
  getAlertLocalizedContent,
  isValidHttpAdvisoryUrl,
  mergeAlertsCatalog
} from '../services/cyberAlertsService';
import { getLanguageProfile } from '../services/languageService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  stopSpeaking
} from '../services/textToSpeechService';
import {
  ALERT_CATEGORIES,
  ALERT_LANGUAGES,
  type AlertCategoryId,
  type AlertFeedResponse,
  type AlertSeverity,
  type AlertSyncStatus,
  type CyberAlertRecord
} from '../types/cyberAlerts';
import type { PageId } from '../types/navigation';
import type { VideoLanguageCode } from '../types/videoLearning';

interface CyberAlertsPageProps {
  onNavigate: (page: PageId, topic?: string) => void;
  initialAlertId?: string | null;
  onClearInitialAlert?: () => void;
}

export function CyberAlertsPage({
  onNavigate,
  initialAlertId,
  onClearInitialAlert
}: CyberAlertsPageProps) {
  const { t } = useTranslation();
  const { currentLanguage } = usePreferences();
  const { isAlertQuizCompleted, alertQuizCompletedCount } = useProgress();
  const audioState = useAudioPlayer();

  const [alerts, setAlerts] = useState<CyberAlertRecord[]>(() =>
    mergeAlertsCatalog(null, false)
  );
  const [syncStatus, setSyncStatus] = useState<AlertSyncStatus>(DEFAULT_ALERT_SYNC_STATUS);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<'all' | AlertSeverity>('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | AlertCategoryId>('all');
  const [selectedLanguageFilter, setSelectedLanguageFilter] = useState<
    'all' | VideoLanguageCode
  >('all');

  const [activeAlert, setActiveAlert] = useState<CyberAlertRecord | null>(null);
  const [autoSpeakModal, setAutoSpeakModal] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [cardVoiceError, setCardVoiceError] = useState<string | null>(null);

  const reloadPublicCatalog = async () => {
    try {
      const feed: AlertFeedResponse = await fetchPublicAlerts();
      setAlerts(mergeAlertsCatalog(feed, false));
      setSyncStatus(feed.syncStatus);
    } catch {
      // Fall back cleanly to built-in verified alerts
    }
  };

  useEffect(() => {
    void reloadPublicCatalog();
  }, []);

  useEffect(() => {
    if (!initialAlertId || alerts.length === 0) return;
    const match = alerts.find((a) => a.id === initialAlertId);
    if (match) {
      setActiveAlert(match);
      setAutoSpeakModal(false);
    }
  }, [initialAlertId, alerts]);

  const guideLangCode: VideoLanguageCode = ALERT_LANGUAGES.includes(
    currentLanguage.code as VideoLanguageCode
  )
    ? (currentLanguage.code as VideoLanguageCode)
    : 'en';

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredAlerts = alerts.filter((alert) => {
    if (selectedSeverity !== 'all' && alert.severity !== selectedSeverity) return false;
    if (selectedCategory !== 'all' && alert.category !== selectedCategory) return false;
    if (
      selectedLanguageFilter !== 'all' &&
      !alert.localized[selectedLanguageFilter]?.reviewed
    ) {
      return false;
    }

    if (!normalizedQuery) return true;
    const { content: loc } = getAlertLocalizedContent(alert, currentLanguage.code);
    const haystack = [
      loc.title,
      loc.shortDescription,
      loc.whatIsThreat,
      alert.originalSource,
      alert.originalTitle,
      t(`cyberAlerts.categories.${alert.category}`)
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedSeverity('all');
    setSelectedCategory('all');
    setSelectedLanguageFilter('all');
  };

  const handleCardListen = async (alert: CyberAlertRecord) => {
    const clipId = `card-alert-${alert.id}`;
    const isPlaying = audioState.activeId === clipId && audioState.status === 'playing';
    const isPaused = audioState.activeId === clipId && audioState.status === 'paused';

    if (isPlaying) {
      pauseSpeaking();
      return;
    }
    if (isPaused) {
      resumeSpeaking();
      return;
    }

    setCardVoiceError(null);
    const { content: loc, displayedLanguage } = getAlertLocalizedContent(
      alert,
      currentLanguage.code
    );
    const res = await speakText({
      text: `${loc.title}. ${loc.voiceScript}`,
      languageCode: displayedLanguage,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: clipId
    });
    if (!res.ok && res.errorMessage) {
      setCardVoiceError(res.errorMessage);
    }
  };

  return (
    <div className="space-y-12 pb-16">
      <div className="mx-auto max-w-6xl space-y-10 px-4 pt-10 sm:px-6">
        {/* Top Row: Back & Admin Verification Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onNavigate('home');
            }}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#164b78] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('common.backToHome')}</span>
          </button>

          <button
            type="button"
            onClick={() => setAdminOpen(true)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:border-[#164b78] hover:text-[#164b78]"
          >
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('cyberAlerts.adminPortalBtn')}</span>
          </button>
        </div>

        {/* Hero Header */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-sm font-bold text-rose-700">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('cyberAlerts.kicker')}</span>
              </div>
              <h1 className="headline-balance mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                {t('cyberAlerts.title')}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                {t('cyberAlerts.subtitle')}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-left lg:text-right">
              <p className="tabular-nums text-xl font-extrabold text-emerald-950">
                {alertQuizCompletedCount} {t('progress.ofLabel')} {alerts.length}
              </p>
              <p className="text-xs font-semibold text-emerald-800">
                {t('cyberAlerts.quizProgressLabel')}
              </p>
            </div>
          </div>

          {/* Honest Periodic Source Monitoring Bar */}
          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#164b78]" aria-hidden="true" />
              <div>
                <p className="font-bold text-slate-900">
                  {t('cyberAlerts.periodicUpdateHeading', {
                    minutes: syncStatus.periodicIntervalMinutes
                  })}
                </p>
                <p className="mt-0.5 text-slate-600">
                  {t('cyberAlerts.trustedSourcesSummary')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
              <span>
                <strong className="text-slate-900">
                  {t('cyberAlerts.lastCheckedLabel')}:
                </strong>{' '}
                {syncStatus.lastCheckedAt
                  ? new Date(syncStatus.lastCheckedAt).toLocaleString()
                  : t('cyberAlerts.notCheckedYet')}
              </span>
              <span>
                <strong className="text-slate-900">
                  {t('cyberAlerts.lastUpdatedSyncLabel')}:
                </strong>{' '}
                {syncStatus.lastSuccessfulUpdateAt
                  ? new Date(syncStatus.lastSuccessfulUpdateAt).toLocaleString()
                  : t('cyberAlerts.manualVerifiedActive')}
              </span>
            </div>
          </div>
        </section>

        {/* 12 Alert Categories Guide */}
        <section aria-labelledby="alert-categories-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="alert-categories-heading"
                className="text-xl font-extrabold text-slate-900 sm:text-2xl"
              >
                {t('cyberAlerts.categoriesHeading')}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {t('cyberAlerts.categoriesSubtitle')}
              </p>
            </div>

            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="text-xs font-bold text-[#164b78] hover:underline"
              >
                {t('cyberAlerts.showAllCategoriesBtn')}
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ALERT_CATEGORIES.map((catId) => {
              const guide = CATEGORY_SAFETY_GUIDES[catId][guideLangCode];
              const count = alerts.filter((a) => a.category === catId).length;
              const isSelected = selectedCategory === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((cur) => (cur === catId ? 'all' : catId))
                  }
                  aria-pressed={isSelected}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-[#164b78] bg-sky-50/75 ring-1 ring-[#164b78]'
                      : 'border-slate-200 bg-white hover:border-[#164b78]/60'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {t(`cyberAlerts.categories.${catId}`)}
                      </h3>
                      <span className="tabular-nums text-xs font-bold text-[#164b78]">
                        {count}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {guide.summary}
                    </p>
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] font-semibold text-emerald-800">
                    {guide.safetyTip}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Search & Filter Controls */}
        <section
          aria-label={t('cyberAlerts.filterSectionLabel')}
          className="rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div className="grid gap-4 md:grid-cols-12 md:items-end">
            <label className="block text-xs font-bold text-slate-800 md:col-span-5">
              <span>{t('cyberAlerts.searchLabel')}</span>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('cyberAlerts.searchPlaceholder')}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-[#164b78] focus:outline-none"
                />
              </div>
            </label>

            <label className="block text-xs font-bold text-slate-800 md:col-span-3">
              <span>{t('cyberAlerts.categoryFilterLabel')}</span>
              <select
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value as 'all' | AlertCategoryId)
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
              >
                <option value="all">{t('cyberAlerts.allCategoriesOpt')}</option>
                {ALERT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`cyberAlerts.categories.${cat}`)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-bold text-slate-800 md:col-span-2">
              <span>{t('cyberAlerts.languageFilterLabel')}</span>
              <select
                value={selectedLanguageFilter}
                onChange={(e) =>
                  setSelectedLanguageFilter(e.target.value as 'all' | VideoLanguageCode)
                }
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
              >
                <option value="all">{t('videoCenter.allLanguagesOpt')}</option>
                {ALERT_LANGUAGES.map((code) => (
                  <option key={code} value={code}>
                    {getLanguageProfile(code).nativeName}
                  </option>
                ))}
              </select>
            </label>

            <div className="md:col-span-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:border-[#164b78]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('videoCenter.resetFiltersBtn')}</span>
              </button>
            </div>
          </div>

          {/* Severity Filter Segmented Buttons */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('cyberAlerts.severityFilterLabel')}>
              {(
                [
                  { id: 'all', label: t('cyberAlerts.severityAll') },
                  { id: 'high', label: t('cyberAlerts.severity.high'), icon: AlertOctagon },
                  { id: 'medium', label: t('cyberAlerts.severity.medium'), icon: AlertTriangle },
                  { id: 'awareness', label: t('cyberAlerts.severity.awareness'), icon: Info }
                ] as const
              ).map((sev) => {
                const active = selectedSeverity === sev.id;
                const Icon = 'icon' in sev ? sev.icon : null;
                return (
                  <button
                    key={sev.id}
                    type="button"
                    onClick={() => setSelectedSeverity(sev.id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[#164b78] bg-[#164b78] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-[#164b78]'
                    }`}
                  >
                    {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{sev.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="tabular-nums text-xs font-semibold text-slate-600">
              {filteredAlerts.length} {t('cyberAlerts.alertsCountLabel')}
            </p>
          </div>
        </section>

        {cardVoiceError && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-950"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
            <span>{cardVoiceError}</span>
          </div>
        )}

        {/* Verified Cyber Alerts Cards Grid */}
        {filteredAlerts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <h3 className="text-lg font-extrabold text-slate-900">
              {t('cyberAlerts.noMatchesTitle')}
            </h3>
            <p className="mt-2 text-sm text-slate-600">{t('cyberAlerts.noMatchesDesc')}</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#164b78] px-4 py-2 text-sm font-bold text-white"
            >
              {t('videoCenter.resetFiltersBtn')}
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredAlerts.map((alert) => {
              const {
                content: loc,
                displayedLanguage,
                isFallback,
                reviewedLanguages
              } = getAlertLocalizedContent(alert, currentLanguage.code);

              const clipId = `card-alert-${alert.id}`;
              const isPlaying =
                audioState.activeId === clipId && audioState.status === 'playing';
              const isPaused =
                audioState.activeId === clipId && audioState.status === 'paused';
              const isLoading =
                audioState.activeId === clipId && audioState.status === 'loading';
              const quizDone = isAlertQuizCompleted(alert.id);

              const sevConfig =
                alert.severity === 'high'
                  ? {
                      label: t('cyberAlerts.severity.high'),
                      cls: 'border-rose-300 bg-rose-50 text-rose-900',
                      icon: AlertOctagon
                    }
                  : alert.severity === 'medium'
                    ? {
                        label: t('cyberAlerts.severity.medium'),
                        cls: 'border-amber-300 bg-amber-50 text-amber-900',
                        icon: AlertTriangle
                      }
                    : {
                        label: t('cyberAlerts.severity.awareness'),
                        cls: 'border-sky-300 bg-sky-50 text-sky-900',
                        icon: Info
                      };
              const SevIcon = sevConfig.icon;
              const safeUrl = isValidHttpAdvisoryUrl(alert.originalSourceUrl)
                ? alert.originalSourceUrl
                : 'https://cybercrime.gov.in/';

              return (
                <article
                  key={alert.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-sm"
                >
                  <div>
                    {/* Severity + Category + Verified Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${sevConfig.cls}`}
                      >
                        <SevIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{sevConfig.label}</span>
                      </span>

                      <div className="flex items-center gap-2.5">
                        {quizDone && (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>{t('progress.completedBadge')}</span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                          <span>{t('cyberAlerts.verifiedBadge')}</span>
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 text-xs font-bold text-[#164b78]">
                      {t(`cyberAlerts.categories.${alert.category}`)}
                    </p>

                    <h2 className="mt-1 text-lg font-extrabold leading-snug text-slate-900">
                      {loc.title}
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {loc.shortDescription}
                    </p>

                    {/* Recommended safety preview */}
                    {loc.recommendedSafetyActions.length > 0 && (
                      <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                        <strong className="text-slate-900">
                          {t('cyberAlerts.safetyTipInline')}:
                        </strong>{' '}
                        {loc.recommendedSafetyActions[0]}
                      </div>
                    )}

                    {isFallback && (
                      <p className="mt-2.5 text-xs font-medium text-amber-800">
                        {t('cyberAlerts.translationFallbackNotice', {
                          selected: currentLanguage.nativeName,
                          displayed: getLanguageProfile(displayedLanguage).nativeName
                        })}
                      </p>
                    )}

                    {/* Clean Unboxed Metadata Lines */}
                    <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      <p>
                        <strong className="text-slate-800">
                          {t('cyberAlerts.sourceLabel')}:
                        </strong>{' '}
                        {alert.originalSource}
                      </p>
                      <p className="tabular-nums">
                        <strong className="text-slate-800">
                          {t('cyberAlerts.publishedLabel')}:
                        </strong>{' '}
                        {alert.publishedDate}
                        {alert.lastUpdatedDate && (
                          <>
                            {' '}
                            ·{' '}
                            <strong className="text-slate-800">
                              {t('cyberAlerts.updatedLabel')}:
                            </strong>{' '}
                            {alert.lastUpdatedDate}
                          </>
                        )}
                      </p>
                      <p>
                        <strong className="text-slate-800">
                          {t('cyberAlerts.languagesAvailLabel')}:
                        </strong>{' '}
                        {reviewedLanguages
                          .map((c) => getLanguageProfile(c).nativeName)
                          .join(', ')}
                      </p>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setActiveAlert(alert);
                        setAutoSpeakModal(false);
                      }}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#164b78] px-4 py-2 text-xs font-bold text-white hover:bg-[#113a5e]"
                    >
                      <span>{t('cyberAlerts.readAlertAndQuizBtn')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCardListen(alert)}
                      disabled={isLoading}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-[#164b78]"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                      ) : isPaused ? (
                        <Play className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
                      )}
                      <span>
                        {isPlaying
                          ? t('audioControls.pause')
                          : isPaused
                            ? t('audioControls.resume')
                            : t('cyberAlerts.listenBtn')}
                      </span>
                    </button>

                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={t('cyberAlerts.viewOriginalAdvisoryBtn')}
                      aria-label={`${t('cyberAlerts.viewOriginalAdvisoryBtn')}: ${loc.title}`}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#164b78] hover:text-[#164b78]"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Section 11: Official Reporting & Need Help Section */}
        <NeedHelpSection />
      </div>

      {activeAlert && (
        <AlertDetailModal
          alert={activeAlert}
          autoSpeakOnOpen={autoSpeakModal}
          onClose={() => {
            setActiveAlert(null);
            setAutoSpeakModal(false);
            onClearInitialAlert?.();
          }}
          onNavigate={onNavigate}
        />
      )}

      {adminOpen && (
        <AdminAlertsManager
          onClose={() => setAdminOpen(false)}
          onCatalogUpdated={() => void reloadPublicCatalog()}
        />
      )}
    </div>
  );
}

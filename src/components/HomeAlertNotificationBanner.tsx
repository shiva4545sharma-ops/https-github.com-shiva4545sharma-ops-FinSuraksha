import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Info,
  Pause,
  Play,
  ShieldCheck,
  Volume2,
  X
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { audioPlayerService } from '../services/audioPlayerService';
import {
  fetchPublicAlerts,
  getAlertLocalizedContent,
  mergeAlertsCatalog
} from '../services/cyberAlertsService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText
} from '../services/textToSpeechService';
import type { AlertFeedResponse, CyberAlertRecord } from '../types/cyberAlerts';

interface HomeAlertNotificationBannerProps {
  onOpenAlert: (alertId: string) => void;
  onViewAllAlerts: () => void;
}

export function HomeAlertNotificationBanner({
  onOpenAlert,
  onViewAllAlerts
}: HomeAlertNotificationBannerProps) {
  const { t } = useTranslation();
  const { currentLanguage } = usePreferences();
  const { isAlertDismissed, dismissAlertBanner } = useProgress();
  const audioState = useAudioPlayer();

  const [alerts, setAlerts] = useState<CyberAlertRecord[]>(() =>
    mergeAlertsCatalog(null, false)
  );
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchPublicAlerts()
      .then((feed: AlertFeedResponse) => {
        if (!active) return;
        setAlerts(mergeAlertsCatalog(feed, false));
      })
      .catch(() => {
        // Seed verified advisories remain available cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleCandidate = alerts.find((a) => !isAlertDismissed(a.id)) ?? null;
  if (!visibleCandidate) {
    return null;
  }

  const { content: loc, displayedLanguage } = getAlertLocalizedContent(
    visibleCandidate,
    currentLanguage.code
  );
  const isCritical = visibleCandidate.severity === 'high';

  const clipId = `home-banner-${visibleCandidate.id}`;
  const isPlaying = audioState.activeId === clipId && audioState.status === 'playing';
  const isPaused = audioState.activeId === clipId && audioState.status === 'paused';
  const isLoading = audioState.activeId === clipId && audioState.status === 'loading';

  const severityStyle =
    visibleCandidate.severity === 'high'
      ? {
          wrap: 'border-rose-200 bg-rose-50/75 text-slate-900',
          iconWrap: 'bg-rose-100 text-rose-800',
          badge: 'text-rose-800',
          label: t('cyberAlerts.severity.high'),
          icon: AlertOctagon
        }
      : visibleCandidate.severity === 'medium'
        ? {
            wrap: 'border-amber-200 bg-amber-50/75 text-slate-900',
            iconWrap: 'bg-amber-100 text-amber-800',
            badge: 'text-amber-800',
            label: t('cyberAlerts.severity.medium'),
            icon: AlertTriangle
          }
        : {
            wrap: 'border-sky-200 bg-sky-50/75 text-slate-900',
            iconWrap: 'bg-sky-100 text-[#164b78]',
            badge: 'text-[#164b78]',
            label: t('cyberAlerts.severity.awareness'),
            icon: Info
          };

  const SevIcon = severityStyle.icon;

  const handleListenBanner = async () => {
    if (isPlaying) {
      pauseSpeaking();
      return;
    }
    if (isPaused) {
      resumeSpeaking();
      return;
    }
    setVoiceNote(null);
    const res = await speakText({
      text: `${loc.title}. ${loc.shortDescription}`,
      languageCode: displayedLanguage,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: clipId
    });
    if (!res.ok && res.errorMessage) {
      setVoiceNote(res.errorMessage);
    }
  };

  return (
    <section
      aria-label={t('cyberAlerts.homeBannerAria')}
      className="mx-auto max-w-6xl px-4 sm:px-6"
    >
      <div className={`rounded-2xl border p-4 sm:p-5 ${severityStyle.wrap}`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <span
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${severityStyle.iconWrap}`}
            >
              <SevIcon className="h-5 w-5" aria-hidden="true" />
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold">
                <span className={severityStyle.badge}>{severityStyle.label}</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-slate-700">
                  {t(`cyberAlerts.categories.${visibleCandidate.category}`)}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{visibleCandidate.originalSource}</span>
                </span>
              </div>

              <h2 className="mt-1 text-base font-extrabold text-slate-900 sm:text-lg">
                {loc.title}
              </h2>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-700">
                {loc.shortDescription}
              </p>

              {voiceNote && (
                <p className="mt-1.5 text-xs font-medium text-amber-900">{voiceNote}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
            <button
              type="button"
              onClick={() => void handleListenBanner()}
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
              <span>{t('cyberAlerts.listenBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenAlert(visibleCandidate.id)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#164b78] px-4 py-2 text-xs font-bold text-white hover:bg-[#113a5e]"
            >
              <span>{t('cyberAlerts.readFullAlertBtn')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onViewAllAlerts}
              className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#164b78]"
            >
              <span>{t('cyberAlerts.allAlertsBtn')}</span>
            </button>

            {!isCritical ? (
              <button
                type="button"
                onClick={() => dismissAlertBanner(visibleCandidate.id)}
                aria-label={t('cyberAlerts.dismissBtn')}
                title={t('cyberAlerts.dismissBtn')}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t('cyberAlerts.dismissBtn')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => dismissAlertBanner(visibleCandidate.id)}
                aria-label={t('cyberAlerts.markReadBtn')}
                title={t('cyberAlerts.markReadBtn')}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t('cyberAlerts.markReadBtn')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

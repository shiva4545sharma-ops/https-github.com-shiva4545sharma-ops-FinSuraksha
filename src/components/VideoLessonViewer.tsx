import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Captions,
  CheckCircle2,
  FileText,
  Gauge,
  Globe2,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import {
  audioPlayerService,
  type AudioSpeed
} from '../services/audioPlayerService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  stopSpeaking
} from '../services/textToSpeechService';
import { getLocalizedLessonContent } from '../data/videoCatalog';
import {
  VIDEO_LANGUAGE_CODES,
  resolveVideoLanguageCode,
  type VideoCatalogEntry,
  type VideoLanguageCode
} from '../types/videoLearning';
import type { PageId } from '../types/navigation';
import { AnimatedLessonPlayer } from './AnimatedLessonPlayer';
import { YouTubeEmbedPlayer } from './YouTubeEmbedPlayer';
import { VideoQuizPanel } from './VideoQuizPanel';

interface VideoLessonViewerProps {
  lesson: VideoCatalogEntry;
  onClose: () => void;
  onNavigatePage: (page: PageId) => void;
  onOpenListenMode: (lessonId: string) => void;
}

export function VideoLessonViewer({
  lesson,
  onClose,
  onNavigatePage,
  onOpenListenMode
}: VideoLessonViewerProps) {
  const { t } = useTranslation();
  const { currentLanguage, languages, changeLanguage } = usePreferences();
  const { isVideoCompleted, markVideoComplete, toggleVideoComplete, recordVideoViewed } = useProgress();
  const audioState = useAudioPlayer();

  const [showTranscript, setShowTranscript] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [replayKey, setReplayKey] = useState(0);

  const videoLangCode = resolveVideoLanguageCode(currentLanguage.code);
  const localized = getLocalizedLessonContent(lesson, videoLangCode);
  const hasLocalizedContent = currentLanguage.code === videoLangCode && Boolean(lesson.localized[videoLangCode]);
  const contentLanguageCode = hasLocalizedContent ? currentLanguage.code : lesson.originalLanguage;
  const completed = isVideoCompleted(lesson.id);

  const languageNames = Object.fromEntries(
    VIDEO_LANGUAGE_CODES.map((code) => {
      const match = languages.find((l) => l.code === code);
      return [code, match ? match.nativeName : code];
    })
  ) as Record<VideoLanguageCode, string>;

  useEffect(() => {
    recordVideoViewed(lesson.id);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      stopSpeaking();
    };
  }, [onClose]);

  const clipId = `viewer-voice-${lesson.id}-${videoLangCode}`;
  const isThisAudio = audioState.activeId === clipId;
  const isPlaying = isThisAudio && audioState.status === 'playing';
  const isPaused = isThisAudio && audioState.status === 'paused';
  const isLoading = isThisAudio && audioState.status === 'loading';

  const handleListenExplanation = async () => {
    setVoiceError(null);
    if (isPlaying) {
      pauseSpeaking();
      return;
    }
    if (isPaused) {
      resumeSpeaking();
      return;
    }
    const res = await speakText({
      text: `${localized.title}. ${localized.narrationScript}`,
      languageCode: contentLanguageCode,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: clipId
    });
    if (!res.ok && res.errorMessage) {
      setVoiceError(res.errorMessage);
    }
  };

  const handleReplayAudio = async () => {
    setVoiceError(null);
    stopSpeaking();
    const res = await speakText({
      text: `${localized.title}. ${localized.narrationScript}`,
      languageCode: contentLanguageCode,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: clipId
    });
    if (!res.ok && res.errorMessage) {
      setVoiceError(res.errorMessage);
    }
  };

  const handleSpeedChange = (speed: AudioSpeed) => {
    audioPlayerService.setSpeed(speed);
  };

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

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-viewer-title"
    >
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Modal Header */}
        <header className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-8">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-emerald-700">
              {t(`videoCenter.categories.${lesson.category}`)} ·{' '}
              {lesson.format === 'animation'
                ? t('videoCenter.formatAnimation')
                : t('videoCenter.formatVideo')}{' '}
              · {lesson.duration} · {t(`videoCenter.difficulty.${lesson.difficulty}`)}
            </p>
            <h2
              id="lesson-viewer-title"
              className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl"
            >
              {localized.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{localized.shortDesc}</p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleVideoComplete(lesson.id)}
              aria-pressed={completed}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                completed
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-[#164b78]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {completed
                  ? t('progress.completedBadge')
                  : t('progress.markComplete')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                onClose();
              }}
              aria-label={t('common.close')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>{t('common.close')}</span>
            </button>
          </div>
        </header>

        <div className="space-y-6 p-5 sm:p-8">
          {/* Quick Language & Listen-Mode Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-800 sm:text-sm">
                <Globe2 className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
                <select
                  aria-label={t('common.languageLabel')}
                  value={currentLanguage.code}
                  onChange={(e) => {
                    stopSpeaking();
                    changeLanguage(e.target.value as typeof currentLanguage.code);
                  }}
                  className="cursor-pointer bg-transparent font-bold text-slate-900 focus:outline-none"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.englishName})
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => void handleListenExplanation()}
                disabled={isLoading}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#164b78] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#113a5e] disabled:opacity-60 sm:text-sm"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : isPaused ? (
                  <Play className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isLoading
                    ? t('audioControls.loadingAudio')
                    : isPlaying
                      ? t('audioControls.pause')
                      : isPaused
                        ? t('audioControls.resume')
                        : t('videoCenter.listenRegionalBtn', {
                            language: languageNames[videoLangCode]
                          })}
                </span>
              </button>

              {(isPlaying || isPaused) && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleReplayAudio()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('videoCenter.replayBtn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-900"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>{t('audioControls.stop')}</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white p-0.5"
                role="group"
                aria-label={t('audioControls.speedLabel')}
              >
                <Gauge className="mx-1.5 h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => handleSpeedChange('normal')}
                  aria-pressed={audioState.speed === 'normal'}
                  className={`min-h-[32px] rounded px-2 py-1 text-xs font-semibold ${
                    audioState.speed === 'normal'
                      ? 'bg-[#164b78] text-white'
                      : 'text-slate-700'
                  }`}
                >
                  {t('audioControls.speedNormal')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSpeedChange('slow')}
                  aria-pressed={audioState.speed === 'slow'}
                  className={`min-h-[32px] rounded px-2 py-1 text-xs font-semibold ${
                    audioState.speed === 'slow'
                      ? 'bg-[#164b78] text-white'
                      : 'text-slate-700'
                  }`}
                >
                  {t('audioControls.speedSlow')}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onClose();
                  onOpenListenMode(lesson.id);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
              >
                <Headphones className="h-4 w-4" aria-hidden="true" />
                <span>{t('videoCenter.listenModeBtn')}</span>
              </button>
            </div>
          </div>

          {!hasLocalizedContent && (
            <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
              This lesson is currently available in {lesson.originalLanguage.toUpperCase()}. The app interface can still use your selected language.
            </p>
          )}

          {voiceError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800"
            >
              {voiceError}
            </p>
          )}

          {/* Player Stage (YouTube OR Animated Scene) */}
          <div key={replayKey}>
            {lesson.provider === 'animation' && lesson.animationSceneId ? (
              <AnimatedLessonPlayer
                lessonId={lesson.id}
                sceneId={lesson.animationSceneId}
                content={localized}
                languageCode={videoLangCode}
              />
            ) : (
              <YouTubeEmbedPlayer
                entry={lesson}
                localizedTitle={localized.title}
                selectedLanguageCode={videoLangCode}
                languageNames={languageNames}
                onListenRegionalNarration={() => void handleReplayAudio()}
              />
            )}
          </div>

          {/* Key Captions & Written Transcript Section */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowCaptions((p) => !p)}
                  aria-pressed={showCaptions}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    showCaptions
                      ? 'border-[#164b78] bg-sky-50 text-[#164b78]'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <Captions className="h-4 w-4" aria-hidden="true" />
                  <span>{t('videoCenter.captionsToggle')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowTranscript((p) => !p)}
                  aria-pressed={showTranscript}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    showTranscript
                      ? 'border-[#164b78] bg-sky-50 text-[#164b78]'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>{t('videoCenter.transcriptToggle')}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onClose();
                  onNavigatePage(lesson.relatedPage);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold text-[#164b78] hover:underline sm:text-sm"
              >
                <span>
                  {t('videoCenter.relatedLessonLabel')}: {relatedLabels[lesson.relatedPage]}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {showCaptions && localized.captions.length > 0 && (
              <ul className="space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-800">
                {localized.captions.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            )}

            {showTranscript && (
              <div className="border-t border-slate-100 pt-3 text-sm leading-relaxed text-slate-700">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  {t('videoCenter.transcriptHeading')}
                </p>
                <p className="mt-1.5">{localized.transcript}</p>
              </div>
            )}
          </div>

          {/* Interactive Post-Lesson Quiz */}
          <VideoQuizPanel
            lessonId={lesson.id}
            questions={localized.quiz}
            isCompleted={completed}
            onMarkCompleted={() => markVideoComplete(lesson.id)}
            onReplayLesson={() => setReplayKey((k) => k + 1)}
          />
        </div>
      </div>
    </div>
  );
}

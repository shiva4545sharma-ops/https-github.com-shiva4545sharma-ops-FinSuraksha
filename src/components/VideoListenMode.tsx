import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Captions,
  ChevronLeft,
  ChevronRight,
  FileText,
  Gauge,
  Globe2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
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
import { LessonThumbnail } from './AnimatedLessonPreviewThumb';
import { AnimatedLessonPlayer } from './AnimatedLessonPlayer';

interface VideoListenModeProps {
  lessons: VideoCatalogEntry[];
  initialLessonId?: string;
  onClose: () => void;
  onOpenFullViewer: (lesson: VideoCatalogEntry) => void;
}

export function VideoListenMode({
  lessons,
  initialLessonId,
  onClose,
  onOpenFullViewer
}: VideoListenModeProps) {
  const { t } = useTranslation();
  const { currentLanguage, languages, changeLanguage } = usePreferences();
  const audioState = useAudioPlayer();

  const initialIdx = Math.max(
    0,
    lessons.findIndex((item) => item.id === initialLessonId)
  );
  const [lessonIdx, setLessonIdx] = useState(initialIdx);
  const [showCaptions, setShowCaptions] = useState(true);
  const [showTranscript, setShowTranscript] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeLesson = lessons[lessonIdx] ?? lessons[0];
  const videoLangCode = resolveVideoLanguageCode(currentLanguage.code);

  const languageNames = Object.fromEntries(
    VIDEO_LANGUAGE_CODES.map((code) => {
      const match = languages.find((l) => l.code === code);
      return [code, match ? match.nativeName : code];
    })
  ) as Record<VideoLanguageCode, string>;

  useEffect(() => {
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

  if (!activeLesson) return null;

  const localized = getLocalizedLessonContent(activeLesson, videoLangCode);
  const hasLocalizedContent = currentLanguage.code === videoLangCode && Boolean(activeLesson.localized[videoLangCode]);
  const contentLanguageCode = hasLocalizedContent ? currentLanguage.code : activeLesson.originalLanguage;
  const clipId = `video-listen-${activeLesson.id}-${videoLangCode}`;
  const isThisAudio = audioState.activeId === clipId;
  const isPlaying = isThisAudio && audioState.status === 'playing';
  const isPaused = isThisAudio && audioState.status === 'paused';
  const isLoading = isThisAudio && audioState.status === 'loading';

  const handlePlayVoice = async () => {
    setErrorMsg(null);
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
      setErrorMsg(res.errorMessage);
    }
  };

  const handleReplay = async () => {
    setErrorMsg(null);
    stopSpeaking();
    const res = await speakText({
      text: `${localized.title}. ${localized.narrationScript}`,
      languageCode: contentLanguageCode,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: clipId
    });
    if (!res.ok && res.errorMessage) {
      setErrorMsg(res.errorMessage);
    }
  };

  const handleSpeedChange = (speed: AudioSpeed) => {
    audioPlayerService.setSpeed(speed);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-listen-heading"
    >
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header Bar */}
        <header className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              {t('videoCenter.listenModeKicker')}
            </p>
            <h2
              id="video-listen-heading"
              className="mt-0.5 text-2xl font-extrabold text-slate-900"
            >
              {t('videoCenter.listenModeTitle')}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {t('videoCenter.listenModeSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800">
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

            <div
              className="inline-flex items-center rounded-xl border border-slate-300 bg-white p-1"
              role="group"
              aria-label={t('audioControls.speedLabel')}
            >
              <Gauge className="mx-1.5 h-4 w-4 text-slate-600" aria-hidden="true" />
              <button
                type="button"
                onClick={() => handleSpeedChange('normal')}
                aria-pressed={audioState.speed === 'normal'}
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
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
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold ${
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
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>{t('common.close')}</span>
            </button>
          </div>
        </header>

        {/* Lesson Counter & All 23 Language Shortcuts */}
        <div className="space-y-2 border-b border-slate-200 bg-white px-5 py-3 sm:px-7">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-600">
            <span>22 Eighth Schedule Languages + English ({languages.length})</span>
            <span className="tabular-nums font-bold text-slate-700 sm:text-sm">
              {lessonIdx + 1} / {lessons.length}
            </span>
          </div>
          <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto pr-1 sm:max-h-none">
            {languages.map((lang) => {
              const active = lang.code === currentLanguage.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  title={`${lang.englishName} (${lang.nativeName})`}
                  onClick={() => {
                    stopSpeaking();
                    changeLanguage(lang.code);
                  }}
                  aria-pressed={active}
                  className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[#164b78] bg-[#164b78] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#164b78]'
                  }`}
                >
                  {lang.nativeName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Visual Stage & Giant Audio Controls */}
        <div className="space-y-6 p-5 sm:p-7">
          <div>
            <p className="text-xs font-bold text-emerald-700">
              {t(`videoCenter.categories.${activeLesson.category}`)} · {activeLesson.duration}
            </p>
            <h3 className="mt-1 text-2xl font-extrabold text-slate-900">
              {localized.title}
            </h3>
          </div>

          {activeLesson.provider === 'animation' && activeLesson.animationSceneId ? (
            <AnimatedLessonPlayer
              lessonId={`listen-${activeLesson.id}`}
              sceneId={activeLesson.animationSceneId}
              content={localized}
              languageCode={videoLangCode}
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <LessonThumbnail
                entry={activeLesson}
                title={localized.title}
                showPlayOverlay={false}
                className="rounded-none"
              />
            </div>
          )}

          {/* Giant Accessible Voice Buttons */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => void handlePlayVoice()}
              disabled={isLoading}
              className={`flex min-h-[60px] items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-base font-extrabold text-white transition-colors ${
                isPlaying
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-[#164b78] hover:bg-[#113a5e]'
              }`}
            >
              {isPlaying ? (
                <Pause className="h-5 w-5" aria-hidden="true" />
              ) : isPaused ? (
                <Play className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              )}
              <span>
                {isLoading
                  ? t('audioControls.loadingAudio')
                  : isPlaying
                    ? t('audioControls.pause')
                    : isPaused
                      ? t('audioControls.resume')
                      : t('videoCenter.playExplanationBtn')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleReplay()}
              disabled={isLoading}
              className="flex min-h-[60px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-800 hover:border-[#164b78]"
            >
              <RotateCcw className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
              <span>{t('videoCenter.replayBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setLessonIdx((p) => (p - 1 + lessons.length) % lessons.length);
              }}
              className="flex min-h-[60px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-800 hover:border-[#164b78]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              <span>{t('videoCenter.prevLessonBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                setLessonIdx((p) => (p + 1) % lessons.length);
              }}
              className="flex min-h-[60px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-800 hover:border-[#164b78]"
            >
              <span>{t('videoCenter.nextLessonBtn')}</span>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {(isPlaying || isPaused || isLoading) && (
            <div>
              <button
                type="button"
                onClick={stopSpeaking}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-900 hover:bg-rose-100"
              >
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{t('audioControls.stop')}</span>
              </button>
            </div>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
            >
              {errorMsg}
            </p>
          )}

          {/* Captions & Transcript Toggle Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowCaptions((p) => !p)}
                aria-pressed={showCaptions}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold sm:text-sm ${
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
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold sm:text-sm ${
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
                onOpenFullViewer(activeLesson);
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 sm:text-sm"
            >
              <span>{t('videoCenter.openFullLessonQuiz')}</span>
            </button>
          </div>

          {showCaptions && localized.captions.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                {t('videoCenter.captionsHeading')}
              </p>
              <ul className="mt-2.5 space-y-2 text-base font-medium text-slate-900">
                {localized.captions.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#164b78]" aria-hidden="true" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showTranscript && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                {t('videoCenter.transcriptHeading')}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                {localized.transcript}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

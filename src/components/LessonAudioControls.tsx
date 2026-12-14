import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2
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

interface LessonAudioControlsProps {
  lessonId: string;
  title: string;
  summary?: string;
  steps: string[];
  compact?: boolean;
  onActiveStepChange?: (stepIndex: number | null) => void;
}

export function LessonAudioControls({
  lessonId,
  title,
  summary,
  steps,
  compact = false,
  onActiveStepChange
}: LessonAudioControlsProps) {
  const { t } = useTranslation();
  const { currentLanguage } = usePreferences();
  const audioState = useAudioPlayer();

  const [currentStep, setCurrentStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const seqCancelledRef = useRef(false);

  const safeSteps = steps.filter((s) => s.trim().length > 0);
  const totalSteps = safeSteps.length;
  const clipPrefix = `lesson-${lessonId}`;
  const isThisLessonActive = Boolean(
    audioState.activeId && audioState.activeId.startsWith(clipPrefix)
  );
  const isPlaying = isThisLessonActive && audioState.status === 'playing';
  const isPaused = isThisLessonActive && audioState.status === 'paused';
  const isLoading = isThisLessonActive && audioState.status === 'loading';

  useEffect(() => {
    setCurrentStep(0);
    setErrorMsg(null);
  }, [lessonId]);

  useEffect(() => {
    if (!isThisLessonActive || audioState.status === 'idle') {
      onActiveStepChange?.(null);
    }
  }, [isThisLessonActive, audioState.status, onActiveStepChange]);

  useEffect(() => {
    return () => {
      seqCancelledRef.current = true;
      const snap = audioPlayerService.getSnapshot();
      if (snap.activeId && snap.activeId.startsWith(clipPrefix)) {
        stopSpeaking();
      }
    };
  }, [clipPrefix]);

  const speakSingleStep = async (stepIndex: number, autoAdvance: boolean) => {
    if (totalSteps === 0) return;
    const boundedIdx = Math.max(0, Math.min(stepIndex, totalSteps - 1));
    setCurrentStep(boundedIdx);
    onActiveStepChange?.(boundedIdx);
    setErrorMsg(null);
    seqCancelledRef.current = false;

    const introPrefix =
      boundedIdx === 0 && !autoAdvance
        ? `${title}. `
        : boundedIdx === 0 && summary
          ? `${title}. ${summary}. `
          : '';
    const textToSpeak = `${introPrefix}${safeSteps[boundedIdx]}`;

    const res = await speakText({
      text: textToSpeak,
      languageCode: currentLanguage.code,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: `${clipPrefix}-step-${boundedIdx}`,
      onEnded: () => {
        if (autoAdvance && !seqCancelledRef.current && boundedIdx + 1 < totalSteps) {
          void speakSingleStep(boundedIdx + 1, true);
        } else {
          onActiveStepChange?.(null);
        }
      }
    });

    if (!res.ok && res.errorMessage) {
      setErrorMsg(res.errorMessage);
      onActiveStepChange?.(null);
    }
  };

  const handleListenFullLesson = () => {
    if (isPlaying) {
      seqCancelledRef.current = true;
      pauseSpeaking();
      return;
    }
    if (isPaused) {
      resumeSpeaking();
      return;
    }
    void speakSingleStep(0, true);
  };

  const handleListenCurrentStep = () => {
    void speakSingleStep(currentStep, false);
  };

  const handlePrevStep = () => {
    const nextIdx = Math.max(0, currentStep - 1);
    void speakSingleStep(nextIdx, false);
  };

  const handleNextStep = () => {
    const nextIdx = Math.min(totalSteps - 1, currentStep + 1);
    void speakSingleStep(nextIdx, false);
  };

  const handleStop = () => {
    seqCancelledRef.current = true;
    stopSpeaking();
    onActiveStepChange?.(null);
  };

  const handleSpeedChange = (speed: AudioSpeed) => {
    audioPlayerService.setSpeed(speed);
  };

  if (totalSteps === 0) return null;

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-slate-50 ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleListenFullLesson}
            disabled={isLoading}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#164b78] disabled:opacity-60 ${
              isPlaying
                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                : 'bg-[#164b78] text-white hover:bg-[#113a5e]'
            }`}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : isPaused ? (
              <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isLoading
                ? t('audioControls.loadingAudio')
                : isPlaying
                  ? t('audioControls.pause')
                  : isPaused
                    ? t('audioControls.resume')
                    : t('audioControls.listenLesson')}
            </span>
          </button>

          {(isPlaying || isPaused || isLoading) && (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-900 hover:bg-rose-100"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{t('audioControls.stop')}</span>
            </button>
          )}
        </div>

        {/* Speed Selector */}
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
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              audioState.speed === 'normal'
                ? 'bg-[#164b78] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t('audioControls.speedNormal')}
          </button>
          <button
            type="button"
            onClick={() => handleSpeedChange('slow')}
            aria-pressed={audioState.speed === 'slow'}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              audioState.speed === 'slow'
                ? 'bg-[#164b78] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t('audioControls.speedSlow')}
          </button>
        </div>
      </div>

      {/* Step-by-Step Controls */}
      {totalSteps > 1 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
          <span className="tabular-nums text-xs font-bold text-slate-700">
            {t('audioControls.stepOf', {
              current: currentStep + 1,
              total: totalSteps
            })}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrevStep}
              disabled={currentStep === 0 || isLoading}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-[#164b78] disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t('audioControls.prevStep')}</span>
            </button>

            <button
              type="button"
              onClick={handleListenCurrentStep}
              disabled={isLoading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#164b78] hover:border-[#164b78] disabled:opacity-45"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('audioControls.repeatStep')}</span>
            </button>

            <button
              type="button"
              onClick={handleNextStep}
              disabled={currentStep >= totalSteps - 1 || isLoading}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-[#164b78] disabled:opacity-45"
            >
              <span>{t('audioControls.nextStep')}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </p>
      )}
    </div>
  );
}

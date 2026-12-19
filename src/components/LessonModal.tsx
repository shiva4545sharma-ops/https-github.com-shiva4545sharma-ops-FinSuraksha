import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bookmark, CheckCircle2, Circle, X } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { audioPlayerService } from '../services/audioPlayerService';
import {
  pauseSpeaking,
  resumeSpeaking,
  speakText,
  stopSpeaking
} from '../services/textToSpeechService';
import type { LessonItem } from '../types/navigation';
import { LESSON_TO_TOPIC_MAP } from '../data/topicQuizzes';
import { LessonAudioControls } from './LessonAudioControls';
import { QuickLessonQuiz } from './QuickLessonQuiz';
import { SpeakerButton } from './SpeakerButton';
import { translateLearningContent } from '../services/contentTranslationService';

interface LessonModalProps {
  lesson: LessonItem | null;
  onClose: () => void;
}

export function LessonModal({ lesson, onClose }: LessonModalProps) {
  const { t } = useTranslation();
  const { currentLanguage } = usePreferences();
  const { isCompleted, toggleLessonComplete, markLessonStarted, isLessonSaved, toggleSaveLesson } = useProgress();
  const audioState = useAudioPlayer();
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);
  const [localizedContent, setLocalizedContent] = useState<{ title: string; category: string; desc: string; points: string[] } | null>(null);
  const [translationLoading, setTranslationLoading] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!lesson || currentLanguage.code === 'en') {
      setLocalizedContent(null);
      setTranslationLoading(false);
      setTranslationError(null);
      return;
    }

    setLocalizedContent(null);
    setTranslationError(null);
    setTranslationLoading(true);
    void translateLearningContent(
      [lesson.title, lesson.category, lesson.desc, ...lesson.points],
      currentLanguage.code
    )
      .then(({ translations }) => {
        if (cancelled) return;
        setLocalizedContent({
          title: translations[0],
          category: translations[1],
          desc: translations[2],
          points: translations.slice(3)
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setTranslationError(
          error instanceof Error ? error.message : 'Could not load this lesson in the selected language.'
        );
      })
      .finally(() => {
        if (!cancelled) setTranslationLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lesson?.id, currentLanguage.code]);

  useEffect(() => {
    if (!lesson) {
      setActiveStepIndex(null);
      return;
    }
    markLessonStarted(lesson.id);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lesson, onClose]);

  if (!lesson) return null;

  const completed = isCompleted(lesson.id);
  const displayTitle = localizedContent?.title ?? lesson.title;
  const displayCategory = localizedContent?.category ?? lesson.category;
  const displayDesc = localizedContent?.desc ?? lesson.desc;
  const displayPoints = localizedContent?.points ?? lesson.points;

  const handleCloseModal = () => {
    stopSpeaking();
    onClose();
  };

  const handleSpeakPoint = (idx: number, pointText: string) => {
    const clipId = `lesson-modal-point-${lesson.id}-${idx}`;
    if (audioState.activeId === clipId && audioState.status === 'playing') {
      pauseSpeaking();
      return;
    }
    if (audioState.activeId === clipId && audioState.status === 'paused') {
      resumeSpeaking();
      return;
    }
    void speakText({
      text: pointText,
      languageCode: currentLanguage.code,
      speed: audioPlayerService.getSnapshot().speed,
      activeId: clipId
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="presentation"
      onClick={handleCloseModal}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lesson-modal-title"
        className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleCloseModal}
          aria-label={t('common.close')}
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-emerald-700">
          <span>{displayCategory}</span>
          <span aria-hidden="true">·</span>
          <span>{lesson.time}</span>
          {completed && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('progress.completedBadge')}</span>
              </span>
            </>
          )}
        </div>

        <h2
          id="lesson-modal-title"
          className="mt-2 pr-10 text-2xl font-bold text-slate-900"
        >
          {lesson.title}
        </h2>

        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {lesson.desc}
        </p>

        {translationLoading && (
          <p className="mt-2 text-sm text-[#164b78]" role="status">
            Loading this lesson in {currentLanguage.nativeName}…
          </p>
        )}
        {translationError && (
          <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="alert">
            {translationError} The original lesson is shown below; please try again when the connection is available.
          </p>
        )}

        <div className="mt-5">
          <LessonAudioControls
            lessonId={`modal-${lesson.id}`}
            title={displayTitle}
            summary={displayDesc}
            steps={displayPoints}
            compact
            onActiveStepChange={setActiveStepIndex}
          />
        </div>

        <h3 className="mt-6 text-base font-bold text-slate-900">
          {t('banking.modalRemember')}
        </h3>

        <ul className="mt-3 space-y-3">
          {displayPoints.map((point, idx) => {
            const pointClipId = `lesson-modal-point-${lesson.id}-${idx}`;
            const isHighlighted = activeStepIndex === idx;
            return (
              <li
                key={point}
                className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 text-sm leading-relaxed transition-colors ${
                  isHighlighted
                    ? 'border-[#164b78] bg-sky-50 text-slate-900'
                    : 'border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </div>
                <SpeakerButton
                  iconOnly
                  status={audioState.status}
                  isActive={audioState.activeId === pointClipId}
                  idleLabel={t('audioControls.listenStep')}
                  playingLabel={t('audioControls.pause')}
                  pausedLabel={t('audioControls.resume')}
                  onClick={() => handleSpeakPoint(idx, point)}
                />
              </li>
            );
          })}
        </ul>

        {/* Topic-Specific Quick Quiz after every lesson */}
        <div className="mt-6">
          <QuickLessonQuiz
            lessonId={lesson.id}
            topicId={LESSON_TO_TOPIC_MAP[lesson.id] ?? 'basics'}
            heading="Quick Check Quiz for This Lesson"
            maxQuestions={2}
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => toggleSaveLesson(lesson.id)}
            aria-pressed={isLessonSaved(lesson.id)}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
              isLessonSaved(lesson.id)
                ? 'border-indigo-400 bg-indigo-50 text-indigo-900'
                : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400'
            }`}
          >
            <Bookmark className={`h-4 w-4 shrink-0 ${isLessonSaved(lesson.id) ? 'fill-current' : ''}`} aria-hidden="true" />
            <span>{isLessonSaved(lesson.id) ? 'Saved' : 'Save Lesson'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleLessonComplete(lesson.id)}
            aria-pressed={completed}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
              completed
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                : 'border-slate-300 bg-white text-slate-800 hover:border-[#164b78] hover:bg-slate-50'
            }`}
          >
            {completed ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            )}
            <span>
              {completed ? t('progress.markIncomplete') : t('progress.markComplete')}
            </span>
          </button>

          <button
            type="button"
            onClick={handleCloseModal}
            className="min-h-[44px] rounded-lg bg-[#164b78] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#113a5e]"
          >
            {t('common.gotIt')}
          </button>
        </div>
      </div>
    </div>
  );
}

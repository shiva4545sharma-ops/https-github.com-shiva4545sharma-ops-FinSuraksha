import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  XCircle
} from 'lucide-react';
import type { LessonQuizQuestion } from '../types/videoLearning';
import { useProgress } from '../context/ProgressContext';
import { VoiceQuizControls } from './VoiceQuizControls';

interface VideoQuizPanelProps {
  lessonId: string;
  questions: LessonQuizQuestion[];
  isCompleted: boolean;
  onMarkCompleted: () => void;
  onReplayLesson: () => void;
}

export function VideoQuizPanel({
  lessonId,
  questions,
  isCompleted,
  onMarkCompleted,
  onReplayLesson
}: VideoQuizPanelProps) {
  const { t } = useTranslation();
  const { recordQuizScore } = useProgress();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setQuestionIndex(0);
    setSelectedOption(null);
    setChecked(false);
    setScore(0);
    setFinished(false);
  }, [lessonId]);

  if (!questions || questions.length === 0) return null;

  const activeQ = questions[questionIndex];
  const isCorrect = checked && selectedOption === activeQ.correct;

  const handleCheck = () => {
    if (selectedOption === null || checked) return;
    const nextScore = selectedOption === activeQ.correct ? score + 1 : score;
    setChecked(true);
    if (selectedOption === activeQ.correct) {
      setScore(nextScore);
    }
    if (questionIndex >= questions.length - 1) {
      recordQuizScore(lessonId, nextScore, questions.length);
      onMarkCompleted();
    }
  };

  const handleNext = () => {
    if (questionIndex + 1 < questions.length) {
      setQuestionIndex((prev) => prev + 1);
      setSelectedOption(null);
      setChecked(false);
    } else {
      onMarkCompleted();
      setFinished(true);
    }
  };

  const handleResetQuiz = () => {
    setQuestionIndex(0);
    setSelectedOption(null);
    setChecked(false);
    setScore(0);
    setFinished(false);
  };

  return (
    <section
      aria-labelledby="video-quiz-heading"
      className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
          <h3 id="video-quiz-heading" className="text-lg font-extrabold text-slate-900">
            {t('videoCenter.quizHeading')}
          </h3>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold">
          {isCompleted && (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {t('progress.completedBadge')}
            </span>
          )}
          <span className="tabular-nums text-slate-600">
            {t('cyberSafety.questionLabel')} {questionIndex + 1} {t('cyberSafety.of')}{' '}
            {questions.length}
          </span>
        </div>
      </div>

      {finished ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-white p-5">
          <p className="tabular-nums text-xl font-extrabold text-slate-900">
            {t('cyberSafety.scoreSummary')}: {score} / {questions.length}
          </p>
          <p className="mt-1.5 text-sm font-medium text-emerald-800">
            {t('videoCenter.quizRecordedNote')}
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleResetQuiz}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#164b78] px-4 py-2 text-sm font-bold text-white hover:bg-[#113a5e]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t('cyberSafety.retakeQuiz')}</span>
            </button>
            <button
              type="button"
              onClick={onReplayLesson}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:border-[#164b78]"
            >
              <span>{t('videoCenter.replayLessonBtn')}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <VoiceQuizControls
            track="banking"
            questionIndex={questionIndex}
            questionText={activeQ.q}
            options={activeQ.options}
            explanationText={checked ? activeQ.explanation : undefined}
            checked={checked}
            onSelectOptionByVoice={(idx) => {
              if (!checked && idx >= 0 && idx < activeQ.options.length) {
                setSelectedOption(idx);
              }
            }}
          />

          <p className="text-base font-bold text-slate-900">{activeQ.q}</p>

          <div className="mt-3 space-y-2.5" role="radiogroup" aria-label={activeQ.q}>
            {activeQ.options.map((opt, idx) => {
              const selected = selectedOption === idx;
              const isAnswerRight = checked && idx === activeQ.correct;
              const isAnswerWrong = checked && selected && idx !== activeQ.correct;

              let optClass =
                'border-slate-300 bg-white text-slate-800 hover:border-[#164b78]';
              if (isAnswerRight) {
                optClass = 'border-emerald-600 bg-emerald-50 text-emerald-950';
              } else if (isAnswerWrong) {
                optClass = 'border-rose-600 bg-rose-50 text-rose-950';
              } else if (selected) {
                optClass = 'border-[#164b78] bg-sky-50 text-[#113a5e]';
              }

              return (
                <button
                  key={`${questionIndex}-${opt}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={checked}
                  onClick={() => setSelectedOption(idx)}
                  className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-colors ${optClass}`}
                >
                  <span className="tabular-nums flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                    {idx + 1}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {isAnswerRight && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                  )}
                  {isAnswerWrong && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {checked && (
            <div
              role="status"
              className={`mt-4 rounded-xl border p-3.5 text-sm ${
                isCorrect
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : 'border-amber-300 bg-amber-50 text-amber-950'
              }`}
            >
              <p className="font-bold">
                {isCorrect ? t('videoCenter.quizCorrect') : t('videoCenter.quizIncorrect')}
              </p>
              <p className="mt-1">{activeQ.explanation}</p>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            {!checked ? (
              <button
                type="button"
                onClick={handleCheck}
                disabled={selectedOption === null}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#164b78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-45"
              >
                {t('cyberSafety.checkAnswer')}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
              >
                {questionIndex + 1 < questions.length
                  ? t('cyberSafety.nextQuestion')
                  : t('videoCenter.finishQuizBtn')}
              </button>
            )}

            <button
              type="button"
              onClick={onReplayLesson}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-[#164b78]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('videoCenter.replayLessonBtn')}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

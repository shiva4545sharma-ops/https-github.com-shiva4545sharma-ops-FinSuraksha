import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Trophy,
  Volume2
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import {
  ALL_TOPIC_QUIZ_QUESTIONS,
  pickLocalizedQuizText,
  type QuizTopicId
} from '../data/topicQuizzes';
import { speakText } from '../services/textToSpeechService';

interface QuickLessonQuizProps {
  lessonId: string;
  topicId: QuizTopicId;
  heading?: string;
  maxQuestions?: number;
}

/**
 * Compact topic-specific quiz displayed right after every lesson, video, or page tutorial.
 */
export function QuickLessonQuiz({
  lessonId,
  topicId,
  heading = 'Quick Knowledge Check',
  maxQuestions = 3
}: QuickLessonQuizProps) {
  const { currentLanguage } = usePreferences();
  const { recordQuizScore, markLessonComplete } = useProgress();

  const questions = useMemo(
    () =>
      ALL_TOPIC_QUIZ_QUESTIONS.filter((item) => item.topic === topicId).slice(
        0,
        maxQuestions
      ),
    [topicId, maxQuestions]
  );

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  if (questions.length === 0) return null;

  const answeredCount = questions.filter((q) => checked[q.id]).length;
  const correctCount = questions.filter(
    (q) => checked[q.id] && answers[q.id] === q.correct
  ).length;
  const allDone = answeredCount === questions.length;

  const handleCheck = (qId: string) => {
    if (answers[qId] === undefined) return;
    const nextChecked = { ...checked, [qId]: true };
    setChecked(nextChecked);

    const isNowAllDone = questions.every((item) => Boolean(nextChecked[item.id]));
    if (isNowAllDone) {
      const score = questions.filter(
        (item) => nextChecked[item.id] && answers[item.id] === item.correct
      ).length;
      recordQuizScore(`lesson-quiz-${lessonId}`, score, questions.length);
      markLessonComplete(lessonId);
    }
  };

  const handleReset = () => {
    setAnswers({});
    setChecked({});
  };

  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
          <h3 className="text-base font-extrabold text-slate-900">{heading}</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#164b78] shadow-xs">
            {correctCount} / {questions.length}
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:border-[#164b78]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {questions.map((q, idx) => {
          const text = pickLocalizedQuizText(q, currentLanguage.code);
          const picked = answers[q.id];
          const isChecked = Boolean(checked[q.id]);
          const isRight = picked === q.correct;

          return (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">
                  <span className="mr-1.5 text-[#164b78]">Q{idx + 1}.</span>
                  {text.q}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    void speakText({
                      text: `${text.q}. ${text.options.join('. ')}`,
                      languageCode: currentLanguage.code,
                      activeId: `quick-quiz-${q.id}`
                    })
                  }
                  aria-label="Read question aloud"
                  className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-[#164b78] hover:border-[#164b78]"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-2.5 space-y-2">
                {text.options.map((opt, optIdx) => {
                  const chosen = picked === optIdx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isChecked}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`flex min-h-[42px] w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                        isChecked && optIdx === q.correct
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold'
                          : isChecked && chosen && !isRight
                            ? 'border-rose-400 bg-rose-50 text-rose-900'
                            : chosen
                              ? 'border-[#164b78] bg-sky-50 text-slate-900 font-semibold'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="font-bold text-[#164b78]">
                        {optIdx + 1}.
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {!isChecked ? (
                <button
                  type="button"
                  disabled={picked === undefined}
                  onClick={() => handleCheck(q.id)}
                  className="mt-3 min-h-[38px] rounded-lg bg-[#164b78] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#113a5e] disabled:opacity-45"
                >
                  Check Answer
                </button>
              ) : (
                <p
                  role="status"
                  className={`mt-3 flex items-start gap-2 rounded-lg p-2.5 text-xs font-medium ${
                    isRight
                      ? 'bg-emerald-50 text-emerald-900'
                      : 'bg-rose-50 text-rose-900'
                  }`}
                >
                  {isRight ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                  )}
                  <span>
                    <strong>{isRight ? 'Correct! ' : 'Not quite. '}</strong>
                    {text.explanation}
                  </span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      {allDone && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-3 text-sm font-bold text-emerald-900">
          <span>
            Quiz complete! You scored {correctCount} out of {questions.length}.
            {correctCount === questions.length ? ' Great job!' : ' Review the explanations above.'}
          </span>
        </div>
      )}
    </section>
  );
}

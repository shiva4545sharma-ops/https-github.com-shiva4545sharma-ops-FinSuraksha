import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';

interface QuizQuestion {
  q: string;
  options: string[];
  correct: number;
  good: string;
  bad: string;
}

export function SafetyQuiz() {
  const { t } = useTranslation();
  const questions = t('cyberSafety.questions', {
    returnObjects: true
  }) as QuizQuestion[];

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  if (!Array.isArray(questions) || questions.length === 0) return null;

  const safeIndex = Math.min(index, questions.length - 1);
  const current = questions[safeIndex];
  const isCorrect = selected === current.correct;

  const handleSelectQuestion = (nextIndex: number) => {
    setIndex(nextIndex);
    setSelected(null);
    setChecked(false);
  };

  return (
    <section
      aria-labelledby="safety-quiz-heading"
      className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12"
    >
      <div className="flex flex-col justify-between lg:col-span-5">
        <div>
          <span className="text-sm font-bold text-emerald-700">
            {t('cyberSafety.quizKicker')}
          </span>
          <h2
            id="safety-quiz-heading"
            className="headline-balance mt-2 text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            {t('cyberSafety.quizTitle')}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            {t('cyberSafety.quizDesc')}
          </p>
        </div>

        <div className="mt-6">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${((safeIndex + 1) / questions.length) * 100}%` }}
            />
          </div>
          <p className="tabular-nums mt-2 text-sm font-medium text-slate-700">
            {t('cyberSafety.questionLabel')} {safeIndex + 1} {t('cyberSafety.of')}{' '}
            {questions.length}
          </p>
        </div>
      </div>

      <div className="lg:col-span-7">
        <fieldset>
          <legend className="text-lg font-bold leading-snug text-slate-900">
            {current.q}
          </legend>

          <div className="mt-4 space-y-3">
            {current.options.map((option, optIdx) => {
              const chosen = selected === optIdx;
              return (
                <label
                  key={option}
                  className={`flex min-h-[52px] cursor-pointer items-start gap-3 rounded-xl border p-4 text-base transition-colors ${
                    chosen
                      ? 'border-[#164b78] bg-slate-50 font-medium text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name={`safety-quiz-${safeIndex}`}
                    checked={chosen}
                    onChange={() => {
                      setSelected(optIdx);
                      setChecked(false);
                    }}
                    className="mt-1 h-4 w-4 accent-[#164b78]"
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={selected === null}
            onClick={() => setChecked(true)}
            className="min-h-[44px] rounded-lg bg-[#164b78] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#113a5e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('cyberSafety.checkAnswer')}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => handleSelectQuestion(safeIndex - 1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t('cyberSafety.prevQuestion')}</span>
            </button>
            <button
              type="button"
              disabled={safeIndex === questions.length - 1}
              onClick={() => handleSelectQuestion(safeIndex + 1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>{t('cyberSafety.nextQuestion')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {checked && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-3 rounded-xl border p-4 text-sm font-medium ${
              isCorrect
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            {isCorrect ? (
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-rose-700"
                aria-hidden="true"
              />
            )}
            <span>{isCorrect ? current.good : current.bad}</span>
          </div>
        )}
      </div>
    </section>
  );
}

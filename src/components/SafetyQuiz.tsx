import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Landmark,
  RotateCcw,
  ShieldCheck
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { VoiceQuizControls } from './VoiceQuizControls';

interface QuizQuestion {
  q: string;
  options: string[];
  correct: number;
  good: string;
  bad: string;
}

type QuizTrack = 'cyber' | 'banking';

export function SafetyQuiz() {
  const { t } = useTranslation();
  const { isCompleted, markLessonComplete, recordQuizScore } = useProgress();

  const cyberQuestions = t('cyberSafety.questions', {
    returnObjects: true
  }) as QuizQuestion[];
  const bankingQuestions = t('cyberSafety.bankingQuestions', {
    returnObjects: true
  }) as QuizQuestion[];

  const [track, setTrack] = useState<QuizTrack>('cyber');
  const [indexByTrack, setIndexByTrack] = useState<Record<QuizTrack, number>>({
    cyber: 0,
    banking: 0
  });
  const [answersByTrack, setAnswersByTrack] = useState<
    Record<QuizTrack, Record<number, number>>
  >({
    cyber: {},
    banking: {}
  });
  const [checkedByTrack, setCheckedByTrack] = useState<
    Record<QuizTrack, Record<number, boolean>>
  >({
    cyber: {},
    banking: {}
  });

  const questions =
    track === 'cyber'
      ? Array.isArray(cyberQuestions)
        ? cyberQuestions
        : []
      : Array.isArray(bankingQuestions)
        ? bankingQuestions
        : [];

  if (questions.length === 0) return null;

  const safeIndex = Math.min(indexByTrack[track], questions.length - 1);
  const current = questions[safeIndex];
  const selected = answersByTrack[track][safeIndex] ?? null;
  const checked = Boolean(checkedByTrack[track][safeIndex]);
  const isCorrect = selected === current.correct;

  const checkedCount = questions.filter((_, idx) => checkedByTrack[track][idx]).length;
  const correctCount = questions.filter(
    (q, idx) => checkedByTrack[track][idx] && answersByTrack[track][idx] === q.correct
  ).length;
  const trackLessonId = track === 'cyber' ? 'cyber-quiz' : 'banking-quiz';
  const trackCompleted = isCompleted(trackLessonId);

  const handleSelectQuestion = (nextIndex: number) => {
    setIndexByTrack((prev) => ({ ...prev, [track]: nextIndex }));
  };

  const handleChooseOption = (optIdx: number) => {
    setAnswersByTrack((prev) => ({
      ...prev,
      [track]: { ...prev[track], [safeIndex]: optIdx }
    }));
    setCheckedByTrack((prev) => ({
      ...prev,
      [track]: { ...prev[track], [safeIndex]: false }
    }));
  };

  const handleCheckAnswer = () => {
    if (selected === null) return;
    const updatedChecked = { ...checkedByTrack[track], [safeIndex]: true };
    setCheckedByTrack((prev) => ({
      ...prev,
      [track]: updatedChecked
    }));

    const allChecked = questions.every((_, idx) => Boolean(updatedChecked[idx]));
    if (allChecked) {
      const nextCorrect = questions.filter(
        (q, idx) => Boolean(updatedChecked[idx]) && answersByTrack[track][idx] === q.correct
      ).length;
      recordQuizScore(trackLessonId, nextCorrect, questions.length);
      markLessonComplete(trackLessonId);
    }
  };

  const handleRetake = () => {
    setIndexByTrack((prev) => ({ ...prev, [track]: 0 }));
    setAnswersByTrack((prev) => ({ ...prev, [track]: {} }));
    setCheckedByTrack((prev) => ({ ...prev, [track]: {} }));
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

          {/* Quiz Track Switcher Tabs */}
          <div
            className="mt-5 inline-flex w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
            role="tablist"
            aria-label={t('cyberSafety.quizTitle')}
          >
            <button
              type="button"
              role="tab"
              aria-selected={track === 'cyber'}
              onClick={() => setTrack('cyber')}
              className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                track === 'cyber'
                  ? 'bg-white text-[#164b78] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('cyberSafety.quizTabs.cyber')}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={track === 'banking'}
              onClick={() => setTrack('banking')}
              className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                track === 'banking'
                  ? 'bg-white text-[#164b78] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Landmark className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('cyberSafety.quizTabs.banking')}</span>
            </button>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${((safeIndex + 1) / questions.length) * 100}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-slate-700">
            <span className="tabular-nums">
              {t('cyberSafety.questionLabel')} {safeIndex + 1} {t('cyberSafety.of')}{' '}
              {questions.length}
            </span>
            <span className="tabular-nums font-bold text-[#164b78]">
              {t('cyberSafety.scoreSummary')}: {correctCount} / {questions.length}
            </span>
          </div>

          {trackCompleted && (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('cyberSafety.passedMsg')}</span>
            </p>
          )}

          {checkedCount > 0 && (
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#164b78] hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('cyberSafety.retakeQuiz')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="lg:col-span-7">
        <VoiceQuizControls
          track={track}
          questionIndex={safeIndex}
          questionText={current.q}
          options={current.options}
          explanationText={checked ? (isCorrect ? current.good : current.bad) : undefined}
          checked={checked}
          onSelectOptionByVoice={handleChooseOption}
        />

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
                  className={`flex min-h-[56px] cursor-pointer items-start gap-3 rounded-xl border p-4 text-base transition-colors ${
                    chosen
                      ? 'border-[#164b78] bg-slate-50 font-medium text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name={`quiz-${track}-${safeIndex}`}
                    checked={chosen}
                    onChange={() => handleChooseOption(optIdx)}
                    className="mt-1 h-4 w-4 accent-[#164b78]"
                  />
                  <span>
                    <strong className="tabular-nums mr-1.5 text-[#164b78]">
                      {optIdx + 1}.
                    </strong>
                    {option}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={selected === null}
            onClick={handleCheckAnswer}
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

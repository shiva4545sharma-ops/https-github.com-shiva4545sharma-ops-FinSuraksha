import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import {
  ALL_TOPIC_QUIZ_QUESTIONS,
  QUIZ_TOPICS,
  getQuizTopicLabel,
  pickLocalizedQuizText,
  type QuizDifficulty,
  type QuizTopicId
} from '../data/topicQuizzes';
import { speakText } from '../services/textToSpeechService';

const DIFFICULTY_STYLES: Record<QuizDifficulty, string> = {
  beginner: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  intermediate: 'bg-amber-50 text-amber-900 border-amber-200',
  advanced: 'bg-purple-50 text-purple-900 border-purple-200'
};

export function TopicQuizHub() {
  const { currentLanguage } = usePreferences();
  const { recordQuizScore, quizScores } = useProgress();

  const [selectedTopic, setSelectedTopic] = useState<QuizTopicId>('basics');
  const [difficulty, setDifficulty] = useState<'all' | QuizDifficulty>('all');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const filteredQuestions = useMemo(() => {
    return ALL_TOPIC_QUIZ_QUESTIONS.filter((q) => {
      if (q.topic !== selectedTopic) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      return true;
    });
  }, [selectedTopic, difficulty]);

  const safeIndex = Math.min(index, Math.max(0, filteredQuestions.length - 1));
  const current = filteredQuestions[safeIndex];
  const topicMeta = QUIZ_TOPICS.find((t) => t.id === selectedTopic) ?? QUIZ_TOPICS[0];

  const checkedCount = filteredQuestions.filter((q) => checked[q.id]).length;
  const correctCount = filteredQuestions.filter(
    (q) => checked[q.id] && answers[q.id] === q.correct
  ).length;
  const savedScore = quizScores[`topic-quiz-${selectedTopic}`];

  const handleSelectTopic = (next: QuizTopicId) => {
    setSelectedTopic(next);
    setIndex(0);
  };

  const handleCheck = () => {
    if (!current || answers[current.id] === undefined) return;
    const nextChecked = { ...checked, [current.id]: true };
    setChecked(nextChecked);

    const allInTopic = ALL_TOPIC_QUIZ_QUESTIONS.filter((q) => q.topic === selectedTopic);
    const doneAll = filteredQuestions.every((q) => Boolean(nextChecked[q.id]));
    if (doneAll && filteredQuestions.length > 0) {
      const score = filteredQuestions.filter(
        (q) => nextChecked[q.id] && answers[q.id] === q.correct
      ).length;
      recordQuizScore(`topic-quiz-${selectedTopic}`, score, filteredQuestions.length);
    } else if (
      allInTopic.length > 0 &&
      allInTopic.every((q) => Boolean(nextChecked[q.id]))
    ) {
      const score = allInTopic.filter(
        (q) => nextChecked[q.id] && answers[q.id] === q.correct
      ).length;
      recordQuizScore(`topic-quiz-${selectedTopic}`, score, allInTopic.length);
    }
  };

  const handleReset = () => {
    const nextAnswers = { ...answers };
    const nextChecked = { ...checked };
    for (const q of filteredQuestions) {
      delete nextAnswers[q.id];
      delete nextChecked[q.id];
    }
    setAnswers(nextAnswers);
    setChecked(nextChecked);
    setIndex(0);
  };

  if (!current) return null;

  const localized = pickLocalizedQuizText(current, currentLanguage.code);
  const picked = answers[current.id];
  const isChecked = Boolean(checked[current.id]);
  const isCorrect = picked === current.correct;

  return (
    <section
      id="financial-quizzes"
      aria-labelledby="topic-quiz-hub-heading"
      className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Interactive Quizzes · 9 Topics · 45 Questions</span>
          </p>
          <h2
            id="topic-quiz-hub-heading"
            className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl"
          >
            Test Your Money & Safety Skills
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
            Practice savings, budgeting, banking, UPI, loans, OTP scams, phishing, and government schemes with instant feedback and explanations.
          </p>
        </div>

        {/* Difficulty Selector */}
        <div
          className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
          role="group"
          aria-label="Difficulty level"
        >
          {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                setDifficulty(lvl);
                setIndex(0);
              }}
              aria-pressed={difficulty === lvl}
              className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold capitalize transition-colors ${
                difficulty === lvl
                  ? 'bg-[#164b78] text-white'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* 9 Topic Pill Selector */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Quiz topics">
        {QUIZ_TOPICS.map((topic) => {
          const active = topic.id === selectedTopic;
          const prev = quizScores[`topic-quiz-${topic.id}`];
          return (
            <button
              key={topic.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectTopic(topic.id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                active
                  ? 'border-[#164b78] bg-[#164b78] text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#164b78]'
              }`}
            >
              <span>{getQuizTopicLabel(topic, currentLanguage.code)}</span>
              {prev && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {prev.score}/{prev.total}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Question Stage */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-lg border px-2.5 py-1 text-xs font-bold capitalize ${DIFFICULTY_STYLES[current.difficulty]}`}
            >
              {current.difficulty}
            </span>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              Question {safeIndex + 1} of {filteredQuestions.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-xs font-extrabold text-[#164b78] shadow-xs tabular-nums">
              <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>
                Score: {correctCount} / {filteredQuestions.length}
              </span>
            </span>
            {savedScore && (
              <span className="hidden text-xs font-semibold text-emerald-700 sm:inline">
                Best: {savedScore.score}/{savedScore.total}
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-200"
            style={{
              width: `${((safeIndex + 1) / Math.max(1, filteredQuestions.length)) * 100}%`
            }}
          />
        </div>

        <div className="mt-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              {getQuizTopicLabel(topicMeta, currentLanguage.code)}
            </p>
            <h3 className="mt-1 text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">
              {localized.q}
            </h3>
          </div>
          <button
            type="button"
            onClick={() =>
              void speakText({
                text: `${localized.q}. ${localized.options.join('. ')}`,
                languageCode: currentLanguage.code,
                activeId: `hub-quiz-${current.id}`
              })
            }
            aria-label="Listen to question"
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#164b78] hover:border-[#164b78]"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Listen</span>
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {localized.options.map((opt, optIdx) => {
            const chosen = picked === optIdx;
            return (
              <button
                key={opt}
                type="button"
                disabled={isChecked}
                onClick={() =>
                  setAnswers((prev) => ({ ...prev, [current.id]: optIdx }))
                }
                className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm font-medium transition-colors sm:text-base ${
                  isChecked && optIdx === current.correct
                    ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-950'
                    : isChecked && chosen && !isCorrect
                      ? 'border-rose-400 bg-rose-50 text-rose-900'
                      : chosen
                        ? 'border-[#164b78] bg-sky-50 font-semibold text-slate-900'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-[#164b78]'
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-[#164b78]">
                  {optIdx + 1}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        {isChecked && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-4 text-sm font-medium ${
              isCorrect
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-rose-200 bg-rose-50 text-rose-950'
            }`}
          >
            {isCorrect ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
            )}
            <span>
              <strong>{isCorrect ? 'Correct! ' : 'Not quite right. '}</strong>
              {localized.explanation}
            </span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={picked === undefined || isChecked}
              onClick={handleCheck}
              className="min-h-[44px] rounded-xl bg-[#164b78] px-5 py-2 text-sm font-bold text-white hover:bg-[#113a5e] disabled:opacity-45"
            >
              Check Answer
            </button>
            {checkedCount > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-[#164b78]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retake</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => setIndex((p) => Math.max(0, p - 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:border-[#164b78] disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={safeIndex >= filteredQuestions.length - 1}
              onClick={() =>
                setIndex((p) => Math.min(filteredQuestions.length - 1, p + 1))
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:border-[#164b78] disabled:opacity-40"
            >
              <span>Next</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

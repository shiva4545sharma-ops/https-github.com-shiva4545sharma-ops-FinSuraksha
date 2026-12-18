import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  PieChart,
  PiggyBank,
  ShieldCheck,
  Wallet
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import type { LessonItem, PageId } from '../types/navigation';
import { BudgetCalculator } from '../components/BudgetCalculator';
import { EmiCalculator } from '../components/EmiCalculator';
import { LessonAudioControls } from '../components/LessonAudioControls';
import { LessonModal } from '../components/LessonModal';
import { SavingsCalculator } from '../components/SavingsCalculator';
import { TopicQuizHub } from '../components/TopicQuizHub';

interface FinancialLiteracyPageProps {
  onNavigate: (page: PageId) => void;
}

type CalculatorTab = 'budget' | 'savings' | 'emi';

export function FinancialLiteracyPage({ onNavigate }: FinancialLiteracyPageProps) {
  const { t } = useTranslation();
  const { isCompleted } = useProgress();
  const [selectedLesson, setSelectedLesson] = useState<LessonItem | null>(null);
  const [activeCalculator, setActiveCalculator] = useState<CalculatorTab>('budget');
  const [activePillarIdx, setActivePillarIdx] = useState<number | null>(null);

  const pillars = t('financialLiteracy.pillars', {
    returnObjects: true
  }) as { title: string; desc: string }[];

  const lessons = t('financialLiteracy.lessons', {
    returnObjects: true
  }) as LessonItem[];

  const pillarIcons = [Wallet, PiggyBank, ShieldCheck];

  const calculatorTabs: { id: CalculatorTab; label: string; icon: typeof PieChart }[] = [
    {
      id: 'budget',
      label: t('financialLiteracy.budgetCalc.kicker'),
      icon: PieChart
    },
    {
      id: 'savings',
      label: t('financialLiteracy.savingsCalc.kicker'),
      icon: PiggyBank
    },
    {
      id: 'emi',
      label: t('financialLiteracy.calcKicker'),
      icon: Calculator
    }
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#164b78] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{t('common.backToHome')}</span>
      </button>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
        <p className="text-sm font-bold text-emerald-700">
          {t('financialLiteracy.kicker')}
        </p>
        <h1 className="headline-balance mt-2 max-w-3xl text-3xl font-extrabold text-slate-900 sm:text-4xl">
          {t('financialLiteracy.title')}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">
          {t('financialLiteracy.subtitle')}
        </p>

        <h2 className="mt-8 text-xl font-bold text-slate-900">
          {t('financialLiteracy.pillarsTitle')}
        </h2>
        <div className="mt-4">
          <LessonAudioControls
            lessonId="financial-literacy-pillars"
            title={t('financialLiteracy.pillarsTitle')}
            summary={t('financialLiteracy.subtitle')}
            steps={
              Array.isArray(pillars)
                ? pillars.map((p) => `${p.title}. ${p.desc}`)
                : []
            }
            onActiveStepChange={setActivePillarIdx}
          />
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {Array.isArray(pillars) &&
            pillars.map((pillar, idx) => {
              const Icon = pillarIcons[idx % pillarIcons.length];
              return (
                <div
                  key={pillar.title}
                  className={`rounded-xl border p-5 transition-colors ${
                    activePillarIdx === idx
                      ? 'border-[#164b78] bg-sky-50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#164b78] shadow-xs">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
        </div>
      </section>

      <section aria-labelledby="fin-lit-lessons-heading">
        <h2
          id="fin-lit-lessons-heading"
          className="text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          {t('financialLiteracy.lessonsTitle')}
        </h2>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {Array.isArray(lessons) &&
            lessons.map((lesson) => {
              const completed = isCompleted(lesson.id);
              return (
                <article
                  key={lesson.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
                        <BarChart3 className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                        <span>
                          {lesson.category} · {lesson.time}
                        </span>
                        {completed && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('progress.completedBadge')}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <h3 className="mt-4 text-xl font-bold text-slate-900">
                      {lesson.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {lesson.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedLesson(lesson)}
                    className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-50 px-4 py-2.5 text-sm font-semibold text-[#164b78] transition-colors hover:bg-[#164b78] hover:text-white"
                  >
                    <span>{t('common.exploreLesson')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </article>
              );
            })}
        </div>
      </section>

      {/* Interactive Financial Calculators Switcher */}
      <div className="space-y-6">
        <div
          className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5"
          role="tablist"
          aria-label={t('financialLiteracy.kicker')}
        >
          {calculatorTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeCalculator === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCalculator(tab.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#164b78] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeCalculator === 'budget' && <BudgetCalculator />}
        {activeCalculator === 'savings' && <SavingsCalculator />}
        {activeCalculator === 'emi' && <EmiCalculator />}
      </div>

      {/* 9-Topic Interactive Financial & Safety Quiz Hub */}
      <TopicQuizHub />

      <LessonModal lesson={selectedLesson} onClose={() => setSelectedLesson(null)} />
    </div>
  );
}

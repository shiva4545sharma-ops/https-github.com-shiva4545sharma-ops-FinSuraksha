import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, BarChart3, PiggyBank, ShieldCheck, Wallet } from 'lucide-react';
import type { LessonItem, PageId } from '../types/navigation';
import { EmiCalculator } from '../components/EmiCalculator';
import { LessonModal } from '../components/LessonModal';

interface FinancialLiteracyPageProps {
  onNavigate: (page: PageId) => void;
}

export function FinancialLiteracyPage({ onNavigate }: FinancialLiteracyPageProps) {
  const { t } = useTranslation();
  const [selectedLesson, setSelectedLesson] = useState<LessonItem | null>(null);

  const pillars = t('financialLiteracy.pillars', {
    returnObjects: true
  }) as { title: string; desc: string }[];

  const lessons = t('financialLiteracy.lessons', {
    returnObjects: true
  }) as LessonItem[];

  const pillarIcons = [Wallet, PiggyBank, ShieldCheck];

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
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {Array.isArray(pillars) &&
            pillars.map((pillar, idx) => {
              const Icon = pillarIcons[idx % pillarIcons.length];
              return (
                <div
                  key={pillar.title}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-5"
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

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {Array.isArray(lessons) &&
            lessons.map((lesson) => (
              <article
                key={lesson.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
                      <BarChart3 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {lesson.category} · {lesson.time}
                    </span>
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
            ))}
        </div>
      </section>

      <EmiCalculator />

      <LessonModal lesson={selectedLesson} onClose={() => setSelectedLesson(null)} />
    </div>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, CheckCircle2, CreditCard, Landmark, ShieldCheck } from 'lucide-react';
import type { LessonItem, PageId } from '../types/navigation';
import { LessonModal } from '../components/LessonModal';
import { SafeImage } from '../components/SafeImage';

interface BankingPageProps {
  onNavigate: (page: PageId) => void;
}

const BANKING_IMAGE = '/src/assets/images/banking_basics_guide_1797217835493.jpg';

export function BankingPage({ onNavigate }: BankingPageProps) {
  const { t } = useTranslation();
  const [selectedLesson, setSelectedLesson] = useState<LessonItem | null>(null);

  const checklistItems = t('banking.checklistItems', {
    returnObjects: true
  }) as string[];

  const lessons = t('banking.lessons', {
    returnObjects: true
  }) as LessonItem[];

  const lessonIcons = [Landmark, ShieldCheck, CreditCard];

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

      <section className="grid items-stretch gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-sm font-bold text-emerald-700">{t('banking.kicker')}</p>
          <h1 className="headline-balance mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            {t('banking.title')}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            {t('banking.subtitle')}
          </p>

          <h2 className="mt-7 text-lg font-bold text-slate-900">
            {t('banking.checklistTitle')}
          </h2>
          <ul className="mt-3 space-y-3">
            {Array.isArray(checklistItems) &&
              checklistItems.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
          </ul>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <SafeImage
              src={BANKING_IMAGE}
              alt={t('banking.imgAlt')}
              fallbackTitle={t('banking.title')}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="banking-lessons-heading">
        <h2
          id="banking-lessons-heading"
          className="text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          {t('banking.lessonsTitle')}
        </h2>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {Array.isArray(lessons) &&
            lessons.map((lesson, idx) => {
              const Icon = lessonIcons[idx % lessonIcons.length];
              return (
                <article
                  key={lesson.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#164b78]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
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
              );
            })}
        </div>
      </section>

      <LessonModal lesson={selectedLesson} onClose={() => setSelectedLesson(null)} />
    </div>
  );
}

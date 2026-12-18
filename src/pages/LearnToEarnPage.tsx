import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  QrCode,
  TrendingUp
} from 'lucide-react';
import type { PageId } from '../types/navigation';
import { QuickLessonQuiz } from '../components/QuickLessonQuiz';

interface LearnToEarnPageProps {
  onNavigate: (page: PageId) => void;
}

export function LearnToEarnPage({ onNavigate }: LearnToEarnPageProps) {
  const { t } = useTranslation();

  const cards = t('learnToEarn.cards', {
    returnObjects: true
  }) as { title: string; desc: string; actionTip: string }[];

  const scamAlertPoints = t('learnToEarn.scamAlertPoints', {
    returnObjects: true
  }) as string[];

  const portals = t('learnToEarn.portals', {
    returnObjects: true
  }) as { name: string; desc: string; url: string }[];

  const cardIcons = [QrCode, GraduationCap, TrendingUp, Briefcase];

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
          {t('learnToEarn.kicker')}
        </p>
        <h1 className="headline-balance mt-2 max-w-3xl text-3xl font-extrabold text-slate-900 sm:text-4xl">
          {t('learnToEarn.title')}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">
          {t('learnToEarn.subtitle')}
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {Array.isArray(cards) &&
            cards.map((card, idx) => {
              const Icon = cardIcons[idx % cardIcons.length];
              return (
                <article
                  key={card.title}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-6"
                >
                  <div>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#164b78] shadow-xs">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h2 className="mt-4 text-xl font-bold text-slate-900">
                      {card.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {card.desc}
                    </p>
                  </div>

                  <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-white p-3.5 text-sm font-medium text-emerald-900">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>{card.actionTip}</span>
                  </div>
                </article>
              );
            })}
        </div>
      </section>

      <section
        aria-labelledby="job-scams-heading"
        className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6 sm:p-8"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2
            id="job-scams-heading"
            className="text-xl font-bold text-slate-900 sm:text-2xl"
          >
            {t('learnToEarn.scamAlertTitle')}
          </h2>
        </div>

        <ul className="mt-4 space-y-2.5">
          {Array.isArray(scamAlertPoints) &&
            scamAlertPoints.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-800 sm:text-base"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-700" />
                <span>{point}</span>
              </li>
            ))}
        </ul>
      </section>

      <section aria-labelledby="portals-heading">
        <h2
          id="portals-heading"
          className="text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          {t('learnToEarn.portalsTitle')}
        </h2>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {Array.isArray(portals) &&
            portals.map((portal) => (
              <a
                key={portal.name}
                href={portal.url}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-md"
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {portal.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {portal.desc}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#164b78]">
                  <span>{t('common.visitOfficial')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </span>
              </a>
            ))}
        </div>
      </section>

      <QuickLessonQuiz
        lessonId="learn-to-earn-page-quiz"
        topicId="govt-schemes"
        heading="Government Schemes & Safe Earning Quiz"
        maxQuestions={3}
      />
    </div>
  );
}

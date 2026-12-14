import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ExternalLink, PlayCircle } from 'lucide-react';
import type { PageId } from '../types/navigation';

interface WatchAndLearnPageProps {
  onNavigate: (page: PageId) => void;
}

interface VideoGuideItem {
  title: string;
  topic: string;
  duration: string;
  source: string;
  desc: string;
  url: string;
}

export function WatchAndLearnPage({ onNavigate }: WatchAndLearnPageProps) {
  const { t } = useTranslation();
  const [selectedTopic, setSelectedTopic] = useState<string>('ALL');

  const items = t('watchAndLearn.items', {
    returnObjects: true
  }) as VideoGuideItem[];
  const safeItems = Array.isArray(items) ? items : [];

  const topicLabels: Record<string, string> = {
    Banking: t('nav.banking'),
    'Digital Payments': t('nav.digitalPayments'),
    'Financial Literacy': t('nav.financialLiteracy'),
    'Cyber Safety': t('nav.cyberSafety'),
    'Learn to Earn': t('nav.learnToEarn')
  };

  const uniqueTopics = useMemo(
    () => Array.from(new Set(safeItems.map((item) => item.topic))),
    [safeItems]
  );

  const visibleItems =
    selectedTopic === 'ALL'
      ? safeItems
      : safeItems.filter((item) => item.topic === selectedTopic);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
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
          {t('watchAndLearn.kicker')}
        </p>
        <h1 className="headline-balance mt-2 max-w-3xl text-3xl font-extrabold text-slate-900 sm:text-4xl">
          {t('watchAndLearn.title')}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">
          {t('watchAndLearn.subtitle')}
        </p>

        <div
          className="mt-6 flex flex-wrap gap-2"
          role="group"
          aria-label={t('nav.topics')}
        >
          <button
            type="button"
            onClick={() => setSelectedTopic('ALL')}
            aria-pressed={selectedTopic === 'ALL'}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              selectedTopic === 'ALL'
                ? 'bg-[#164b78] text-white'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#164b78]'
            }`}
          >
            {t('watchAndLearn.filterAll')}
          </button>

          {uniqueTopics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setSelectedTopic(topic)}
              aria-pressed={selectedTopic === topic}
              className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                selectedTopic === topic
                  ? 'bg-[#164b78] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-[#164b78]'
              }`}
            >
              {topicLabels[topic] || topic}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item) => (
          <article
            key={item.title}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <PlayCircle className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {topicLabels[item.topic] || item.topic} · {item.duration}
                </span>
              </div>

              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {item.title}
              </h2>
              <p className="mt-1 text-xs font-semibold text-emerald-700">
                {item.source}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.desc}
              </p>
            </div>

            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-[#164b78] transition-colors hover:bg-[#164b78] hover:text-white"
            >
              <span>{t('watchAndLearn.watchBtn')}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </article>
        ))}
      </section>

      <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        {t('watchAndLearn.attributionNote')}
      </p>
    </div>
  );
}

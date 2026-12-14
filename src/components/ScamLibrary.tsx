import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowRight,
  Search,
  ShieldCheck,
  X
} from 'lucide-react';
import { stopSpeaking } from '../services/textToSpeechService';
import { LessonAudioControls } from './LessonAudioControls';

export interface ScamCase {
  title: string;
  type: string;
  risk: 'High' | 'Medium';
  body: string;
  signs: string[];
  action: string;
}

export function ScamLibrary() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [selectedCase, setSelectedCase] = useState<ScamCase | null>(null);

  const cases = t('cyberSafety.cases', { returnObjects: true }) as ScamCase[];
  const safeCases = Array.isArray(cases) ? cases : [];

  const filtered = safeCases.filter((item) =>
    `${item.title} ${item.type} ${item.body}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  useEffect(() => {
    if (!selectedCase) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        setSelectedCase(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCase]);

  return (
    <section aria-labelledby="scam-library-heading" className="space-y-6">
      <div>
        <h2
          id="scam-library-heading"
          className="text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          {t('cyberSafety.scamTitle')}
        </h2>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-600">
          {t('cyberSafety.scamDesc')}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex min-h-[46px] w-full max-w-md items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 focus-within:border-[#164b78]">
          <Search className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('common.searchPlaceholder')}
            aria-label={t('cyberSafety.searchLabel')}
            className="w-full bg-transparent text-base text-slate-900 placeholder:text-slate-500 focus:outline-none"
          />
        </label>

        <p className="tabular-nums text-sm font-medium text-slate-600">
          {filtered.length} {t('cyberSafety.examplesCount')}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-base text-slate-600">
          {t('common.noResults')}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((item) => (
            <article
              key={item.title}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      item.risk === 'High' ? 'text-rose-700' : 'text-amber-700'
                    }`}
                  >
                    {item.risk === 'High'
                      ? t('cyberSafety.riskHigh')
                      : t('cyberSafety.riskMedium')}
                  </span>
                </div>

                <p className="mt-4 text-xs font-medium text-slate-500">
                  {item.type}
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.body}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCase(item)}
                className="mt-5 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                <span>{t('cyberSafety.seeSigns')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      )}

      {selectedCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="presentation"
          onClick={() => setSelectedCase(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-modal-title"
            className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedCase(null)}
              aria-label={t('common.close')}
              className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <p className="text-sm font-semibold text-amber-700">
              {selectedCase.type}
            </p>
            <h3
              id="case-modal-title"
              className="mt-1 pr-10 text-2xl font-bold text-slate-900"
            >
              {selectedCase.title}
            </h3>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {selectedCase.body}
            </p>

            <div className="mt-4">
              <LessonAudioControls
                lessonId={`scam-${selectedCase.title.slice(0, 24)}`}
                title={selectedCase.title}
                summary={selectedCase.body}
                steps={[
                  ...selectedCase.signs,
                  `${t('cyberSafety.whatToDo')}: ${selectedCase.action}`
                ]}
                compact
              />
            </div>

            <h4 className="mt-5 text-base font-bold text-slate-900">
              {t('cyberSafety.warningSigns')}
            </h4>
            <ul className="mt-2.5 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
              {selectedCase.signs.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-950">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <div>
                <strong className="font-bold">{t('cyberSafety.whatToDo')}:</strong>{' '}
                <span>{selectedCase.action}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedCase(null)}
              className="mt-6 min-h-[44px] w-full rounded-lg bg-[#164b78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#113a5e]"
            >
              {t('cyberSafety.closeCase')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

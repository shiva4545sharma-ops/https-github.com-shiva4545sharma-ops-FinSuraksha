import { useTranslation } from 'react-i18next';
import { ExternalLink, Headphones, PhoneCall } from 'lucide-react';

export function EmergencyBanner() {
  const { t } = useTranslation();

  return (
    <section
      id="emergency-help"
      aria-labelledby="emergency-heading"
      className="bg-[#164b78] text-white"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
            <Headphones className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="emergency-heading"
              className="text-xl font-bold text-white sm:text-2xl"
            >
              {t('emergency.title')}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-100 sm:text-base">
              {t('emergency.desc')}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
          <a
            href="tel:1930"
            className="flex min-h-[48px] items-center gap-3 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-white transition-colors hover:bg-white/20"
          >
            <PhoneCall className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
            <span>
              <span className="block text-xs text-slate-200">
                {t('emergency.helplineLabel')}
              </span>
              <span className="tabular-nums text-xl font-bold tracking-wide">
                {t('emergency.helplineNumber')}
              </span>
            </span>
          </a>

          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#164b78] transition-colors hover:bg-slate-100"
          >
            <span>{t('emergency.reportBtn')}</span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

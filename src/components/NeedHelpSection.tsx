import { useTranslation } from 'react-i18next';
import {
  Building2,
  ExternalLink,
  Info,
  LifeBuoy,
  PhoneCall
} from 'lucide-react';

export function NeedHelpSection() {
  const { t } = useTranslation();

  return (
    <section
      id="need-help-cybercrime"
      aria-labelledby="need-help-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <div className="flex items-center gap-2.5 text-sm font-bold text-[#164b78]">
            <LifeBuoy className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t('cyberAlerts.needHelpKicker')}</span>
          </div>

          <h2
            id="need-help-heading"
            className="text-2xl font-extrabold text-slate-900 sm:text-3xl"
          >
            {t('cyberAlerts.needHelpTitle')}
          </h2>

          <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
            {t('cyberAlerts.needHelpDesc')}
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950 sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
            <span>{t('cyberAlerts.educationalPlatformDisclaimer')}</span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:w-[430px] lg:grid-cols-1">
          <a
            href="tel:1930"
            className="flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-950 transition-colors hover:bg-rose-100"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-rose-700">
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-xs font-semibold text-rose-800">
                  {t('cyberAlerts.helplineLabel')}
                </span>
                <span className="tabular-nums text-xl font-extrabold tracking-wide text-rose-950">
                  1930
                </span>
              </div>
            </div>
            <span className="text-xs font-bold underline">
              {t('cyberAlerts.callNowLabel')}
            </span>
          </a>

          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[56px] items-center justify-between gap-3 rounded-xl bg-[#164b78] px-4 py-3 text-white transition-colors hover:bg-[#113a5e]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                <ExternalLink className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-xs text-slate-200">
                  {t('cyberAlerts.officialPortalLabel')}
                </span>
                <span className="block text-sm font-bold text-white">
                  cybercrime.gov.in
                </span>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-slate-200" aria-hidden="true" />
          </a>

          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 sm:col-span-2 lg:col-span-1">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#164b78]" aria-hidden="true" />
            <span>{t('cyberAlerts.contactBankAdvice')}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

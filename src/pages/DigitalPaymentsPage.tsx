import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  IndianRupee,
  LockKeyhole,
  ShieldCheck
} from 'lucide-react';
import type { PageId } from '../types/navigation';
import { SafeImage } from '../components/SafeImage';
import { UpiSimulator } from '../components/UpiSimulator';

interface DigitalPaymentsPageProps {
  onNavigate: (page: PageId) => void;
}

const DIGITAL_IMAGE = '/src/assets/images/digital_payments_upi_1797217859890.jpg';

export function DigitalPaymentsPage({ onNavigate }: DigitalPaymentsPageProps) {
  const { t } = useTranslation();
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>([false, false, false]);

  const rules = t('digitalPayments.rules', {
    returnObjects: true
  }) as { title: string; desc: string }[];

  const practiceChecks = t('digitalPayments.practiceChecks', {
    returnObjects: true
  }) as string[];

  const toggleStep = (index: number) => {
    setCheckedSteps((prev) => prev.map((v, i) => (i === index ? !v : v)));
  };

  const allChecked = checkedSteps.every(Boolean);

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
          <p className="text-sm font-bold text-emerald-700">
            {t('digitalPayments.kicker')}
          </p>
          <h1 className="headline-balance mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
            {t('digitalPayments.title')}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            {t('digitalPayments.subtitle')}
          </p>

          <h2 className="mt-7 text-lg font-bold text-slate-900">
            {t('digitalPayments.rulesTitle')}
          </h2>
          <div className="mt-3 space-y-4">
            {Array.isArray(rules) &&
              rules.map((rule) => (
                <div key={rule.title} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {rule.title}
                    </h3>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-600">
                      {rule.desc}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <SafeImage
              src={DIGITAL_IMAGE}
              alt={t('digitalPayments.imgAlt')}
              fallbackTitle={t('digitalPayments.title')}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Interactive UPI & Digital Banking Practice Simulator */}
      <UpiSimulator />

      {/* Interactive Safe Payment Practice Card */}
      <section
        aria-labelledby="practice-upi-heading"
        className="grid items-center gap-8 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 sm:p-10 lg:grid-cols-12"
      >
        <div className="lg:col-span-6">
          <h2
            id="practice-upi-heading"
            className="text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            {t('digitalPayments.practiceTitle')}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-700">
            {t('digitalPayments.practiceSub')}
          </p>

          <button
            type="button"
            onClick={() => onNavigate('cyber-safety')}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#164b78] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#113a5e]"
          >
            <span>{t('digitalPayments.exploreScams')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <IndianRupee className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {t('digitalPayments.practiceTitle')}
                </p>
                <p className="text-xs text-slate-500">
                  {t('digitalPayments.practiceCaption')}
                </p>
              </div>
            </div>
            <BadgeCheck
              className={`h-6 w-6 shrink-0 ${
                allChecked ? 'text-emerald-600' : 'text-slate-300'
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="py-5 text-center">
            <span className="tabular-nums text-4xl font-extrabold text-[#164b78]">
              {t('digitalPayments.practiceAmount')}
            </span>
          </div>

          <div className="space-y-2.5">
            {Array.isArray(practiceChecks) &&
              practiceChecks.map((label, idx) => {
                const isChecked = checkedSteps[idx];
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleStep(idx)}
                    aria-pressed={isChecked}
                    className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                      isChecked
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#164b78]'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${
                        isChecked ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
          </div>

          {allChecked && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-900"
            >
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>{t('digitalPayments.practiceDoneMsg')}</span>
            </div>
          )}

          <p className="mt-4 flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2.5 text-xs text-slate-600">
            <LockKeyhole className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <span>{t('digitalPayments.practiceWarning')}</span>
          </p>
        </div>
      </section>
    </div>
  );
}

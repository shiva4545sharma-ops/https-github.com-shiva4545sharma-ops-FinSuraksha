import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calculator, Lightbulb } from 'lucide-react';

export function EmiCalculator() {
  const { t } = useTranslation();
  const [principal, setPrincipal] = useState('50000');
  const [rate, setRate] = useState('12');
  const [months, setMonths] = useState('12');

  const p = Math.max(0, Number(principal) || 0);
  const r = Math.max(0, Number(rate) || 0) / 1200;
  const n = Math.max(1, Math.min(600, Math.floor(Number(months) || 1)));

  const emi = useMemo(
    () => (r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)),
    [p, r, n]
  );

  const totalRepayment = emi * n;
  const totalInterest = Math.max(0, totalRepayment - p);

  const formatRupees = (value: number) =>
    '₹' + Math.round(value || 0).toLocaleString('en-IN');

  return (
    <section
      aria-labelledby="emi-calc-heading"
      className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-2 lg:gap-12"
    >
      <div className="flex flex-col justify-center">
        <span className="text-sm font-bold text-emerald-700">
          {t('financialLiteracy.calcKicker')}
        </span>
        <h2
          id="emi-calc-heading"
          className="headline-balance mt-2 text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          {t('financialLiteracy.calcTitle')}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {t('financialLiteracy.calcIntro')}
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-950">
          <Lightbulb
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <span>{t('financialLiteracy.calcNote')}</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
        <div className="flex items-center gap-3 pb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#164b78] text-white">
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="text-lg font-bold text-slate-900">
            {t('financialLiteracy.calcKicker')}
          </h3>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.loanAmount')}
            </span>
            <input
              type="number"
              min="0"
              step="1000"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.interestRate')}
            </span>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.tenureMonths')}
            </span>
            <input
              type="number"
              min="1"
              max="600"
              value={months}
              onChange={(e) => setMonths(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>
        </div>

        <div className="mt-6 space-y-3 border-t border-slate-200 pt-5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-slate-700">
              {t('financialLiteracy.monthlyEmi')}
            </span>
            <strong className="tabular-nums text-2xl font-extrabold text-[#164b78]">
              {formatRupees(emi)}
            </strong>
          </div>
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-slate-600">{t('financialLiteracy.totalRepayment')}</span>
            <span className="tabular-nums font-bold text-slate-900">
              {formatRupees(totalRepayment)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-slate-600">{t('financialLiteracy.totalInterest')}</span>
            <span className="tabular-nums font-bold text-slate-900">
              {formatRupees(totalInterest)}
            </span>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-600">
          {t('financialLiteracy.calcDisclaimer')}
        </p>
      </div>
    </section>
  );
}

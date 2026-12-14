import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PiggyBank, TrendingUp } from 'lucide-react';

export function SavingsCalculator() {
  const { t } = useTranslation();
  const [monthly, setMonthly] = useState('2000');
  const [rate, setRate] = useState('7');
  const [years, setYears] = useState('5');

  const p = Math.max(0, Number(monthly) || 0);
  const annualRate = Math.max(0, Math.min(50, Number(rate) || 0));
  const y = Math.max(1, Math.min(40, Math.floor(Number(years) || 1)));

  const months = y * 12;
  const r = annualRate / 1200;

  const maturity = useMemo(() => {
    if (r === 0) return p * months;
    return p * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
  }, [p, r, months]);

  const invested = p * months;
  const interestEarned = Math.max(0, maturity - invested);

  const formatRupees = (value: number) =>
    '₹' + Math.round(value || 0).toLocaleString('en-IN');

  return (
    <section
      id="savings-calculator"
      aria-labelledby="savings-calc-heading"
      className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-2 lg:gap-12"
    >
      <div className="flex flex-col justify-center">
        <span className="text-sm font-bold text-emerald-700">
          {t('financialLiteracy.savingsCalc.kicker')}
        </span>
        <h2
          id="savings-calc-heading"
          className="headline-balance mt-2 text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          {t('financialLiteracy.savingsCalc.title')}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {t('financialLiteracy.savingsCalc.intro')}
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-950">
          <TrendingUp
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <span>{t('financialLiteracy.savingsCalc.disclaimer')}</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
        <div className="flex items-center gap-3 pb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 text-white">
            <PiggyBank className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="text-lg font-bold text-slate-900">
            {t('financialLiteracy.savingsCalc.kicker')}
          </h3>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.savingsCalc.monthlyLabel')}
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={monthly}
              onChange={(e) => setMonthly(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.savingsCalc.rateLabel')}
            </span>
            <input
              type="number"
              min="0"
              max="50"
              step="0.5"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.savingsCalc.yearsLabel')}
            </span>
            <input
              type="number"
              min="1"
              max="40"
              value={years}
              onChange={(e) => setYears(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>
        </div>

        <div className="mt-6 space-y-3 border-t border-slate-200 pt-5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-slate-700">
              {t('financialLiteracy.savingsCalc.maturityLabel')}
            </span>
            <strong className="tabular-nums text-2xl font-extrabold text-emerald-700">
              {formatRupees(maturity)}
            </strong>
          </div>
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-slate-600">
              {t('financialLiteracy.savingsCalc.investedLabel')}
            </span>
            <span className="tabular-nums font-bold text-slate-900">
              {formatRupees(invested)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-slate-600">
              {t('financialLiteracy.savingsCalc.interestEarnedLabel')}
            </span>
            <span className="tabular-nums font-bold text-emerald-700">
              {formatRupees(interestEarned)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

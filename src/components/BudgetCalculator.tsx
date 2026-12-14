import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle2, PieChart } from 'lucide-react';

export function BudgetCalculator() {
  const { t } = useTranslation();
  const [income, setIncome] = useState('25000');
  const [needs, setNeeds] = useState('13000');
  const [wants, setWants] = useState('5000');
  const [savings, setSavings] = useState('5000');

  const monthlyIncome = Math.max(0, Number(income) || 0);
  const needsVal = Math.max(0, Number(needs) || 0);
  const wantsVal = Math.max(0, Number(wants) || 0);
  const savingsVal = Math.max(0, Number(savings) || 0);

  const totalOutflow = needsVal + wantsVal + savingsVal;
  const remainingBalance = monthlyIncome - totalOutflow;
  const isHealthy = remainingBalance >= 0;

  const baseForShare = Math.max(monthlyIncome, totalOutflow, 1);
  const needsPct = Math.round((needsVal / baseForShare) * 100);
  const wantsPct = Math.round((wantsVal / baseForShare) * 100);
  const savingsPct = Math.round((savingsVal / baseForShare) * 100);

  const formatRupees = (value: number) => {
    const rounded = Math.round(value || 0);
    const sign = rounded < 0 ? '-' : '';
    return `${sign}₹${Math.abs(rounded).toLocaleString('en-IN')}`;
  };

  return (
    <section
      id="budget-calculator"
      aria-labelledby="budget-calc-heading"
      className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-2 lg:gap-12"
    >
      <div className="flex flex-col justify-center">
        <span className="text-sm font-bold text-emerald-700">
          {t('financialLiteracy.budgetCalc.kicker')}
        </span>
        <h2
          id="budget-calc-heading"
          className="headline-balance mt-2 text-2xl font-bold text-slate-900 sm:text-3xl"
        >
          {t('financialLiteracy.budgetCalc.title')}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {t('financialLiteracy.budgetCalc.intro')}
        </p>

        {/* Visual allocation breakdown bar */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold text-slate-700">
            {t('financialLiteracy.budgetCalc.breakdownTitle')}
          </p>

          <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="bg-[#164b78] transition-all duration-200"
              style={{ width: `${Math.min(100, needsPct)}%` }}
            />
            <div
              className="bg-amber-500 transition-all duration-200"
              style={{
                width: `${Math.min(Math.max(0, 100 - needsPct), wantsPct)}%`
              }}
            />
            <div
              className="bg-emerald-600 transition-all duration-200"
              style={{
                width: `${Math.min(
                  Math.max(0, 100 - needsPct - wantsPct),
                  savingsPct
                )}%`
              }}
            />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold">
            <div className="text-[#164b78]">
              <span>{t('financialLiteracy.budgetCalc.needsShare')}: </span>
              <span className="tabular-nums">{needsPct}%</span>
            </div>
            <div className="text-amber-800">
              <span>{t('financialLiteracy.budgetCalc.wantsShare')}: </span>
              <span className="tabular-nums">{wantsPct}%</span>
            </div>
            <div className="text-emerald-700">
              <span>{t('financialLiteracy.budgetCalc.savingsShare')}: </span>
              <span className="tabular-nums">{savingsPct}%</span>
            </div>
          </div>
        </div>

        <div
          role="status"
          className={`mt-4 flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed ${
            isHealthy
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-rose-200 bg-rose-50 text-rose-950'
          }`}
        >
          {isHealthy ? (
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-700"
              aria-hidden="true"
            />
          )}
          <div>
            <p className="font-bold">
              {isHealthy
                ? t('financialLiteracy.budgetCalc.surplusStatus')
                : t('financialLiteracy.budgetCalc.deficitStatus')}
            </p>
            <p className="mt-1">
              {isHealthy
                ? t('financialLiteracy.budgetCalc.tipHealthy')
                : t('financialLiteracy.budgetCalc.tipAdjust')}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
        <div className="flex items-center gap-3 pb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#164b78] text-white">
            <PieChart className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="text-lg font-bold text-slate-900">
            {t('financialLiteracy.budgetCalc.kicker')}
          </h3>
        </div>

        <div className="space-y-3.5">
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.budgetCalc.incomeLabel')}
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.budgetCalc.needsLabel')}
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={needs}
              onChange={(e) => setNeeds(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.budgetCalc.wantsLabel')}
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={wants}
              onChange={(e) => setWants(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-800">
              {t('financialLiteracy.budgetCalc.savingsLabel')}
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={savings}
              onChange={(e) => setSavings(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base font-semibold text-slate-900 focus:border-[#164b78]"
            />
          </label>
        </div>

        <div className="mt-6 space-y-3 border-t border-slate-200 pt-5">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-slate-600">
              {t('financialLiteracy.budgetCalc.totalExpensesLabel')}
            </span>
            <span className="tabular-nums font-bold text-slate-900">
              {formatRupees(totalOutflow)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-slate-700">
              {t('financialLiteracy.budgetCalc.balanceLabel')}
            </span>
            <strong
              className={`tabular-nums text-2xl font-extrabold ${
                isHealthy ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatRupees(remainingBalance)}
            </strong>
          </div>
        </div>
      </div>
    </section>
  );
}

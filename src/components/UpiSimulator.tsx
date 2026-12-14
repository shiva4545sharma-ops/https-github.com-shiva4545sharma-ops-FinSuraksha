import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  Delete,
  LockKeyhole,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  XCircle
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';

interface UpiScenario {
  id: string;
  label: string;
  recipient: string;
  upiId: string;
  amount: string;
  note: string;
  isScam: boolean;
  feedbackTitle: string;
  feedbackBody: string;
}

type OutcomeState =
  | { kind: 'safe-approved'; title: string; body: string }
  | { kind: 'scam-approved'; title: string; body: string }
  | { kind: 'scam-declined'; title: string; body: string }
  | { kind: 'legit-declined'; title: string; body: string }
  | null;

export function UpiSimulator() {
  const { t } = useTranslation();
  const { isCompleted, markLessonComplete } = useProgress();

  const scenarios = t('digitalPayments.simulator.scenarios', {
    returnObjects: true
  }) as UpiScenario[];
  const safeScenarios = Array.isArray(scenarios) ? scenarios : [];

  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [pin, setPin] = useState('');
  const [outcome, setOutcome] = useState<OutcomeState>(null);

  if (safeScenarios.length === 0) return null;

  const activeScenario =
    safeScenarios[Math.min(scenarioIdx, safeScenarios.length - 1)];
  const simCompleted = isCompleted('upi-simulator');

  const handleSelectScenario = (idx: number) => {
    setScenarioIdx(idx);
    setPin('');
    setOutcome(null);
  };

  const handleDigit = (digit: string) => {
    if (outcome !== null || pin.length >= 4) return;
    setPin((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (outcome !== null) return;
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (outcome !== null) return;
    setPin('');
  };

  const handleApprove = () => {
    if (pin.length < 4) return;
    if (activeScenario.isScam) {
      setOutcome({
        kind: 'scam-approved',
        title: t('digitalPayments.simulator.scamBlockedTitle'),
        body: activeScenario.feedbackBody
      });
    } else {
      setOutcome({
        kind: 'safe-approved',
        title: activeScenario.feedbackTitle,
        body: activeScenario.feedbackBody
      });
      markLessonComplete('upi-simulator');
    }
  };

  const handleDecline = () => {
    if (activeScenario.isScam) {
      setOutcome({
        kind: 'scam-declined',
        title: activeScenario.feedbackTitle,
        body: activeScenario.feedbackBody
      });
      markLessonComplete('upi-simulator');
    } else {
      setOutcome({
        kind: 'legit-declined',
        title: t('digitalPayments.simulator.declineBtn'),
        body: activeScenario.feedbackBody
      });
    }
  };

  const handleReset = () => {
    setPin('');
    setOutcome(null);
  };

  return (
    <section
      aria-labelledby="upi-simulator-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-bold text-emerald-700">
            {t('digitalPayments.simulator.kicker')}
          </p>
          <h2
            id="upi-simulator-heading"
            className="headline-balance mt-1 text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            {t('digitalPayments.simulator.title')}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-600">
            {t('digitalPayments.simulator.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-600">
          <span>{t('digitalPayments.simulator.badge')}</span>
          {simCompleted && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('progress.completedBadge')}</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Scenario Switcher Tabs */}
      <div className="mt-6">
        <p className="text-sm font-semibold text-slate-800">
          {t('digitalPayments.simulator.scenarioLabel')}
        </p>
        <div
          className="mt-2.5 grid gap-2.5 md:grid-cols-3"
          role="group"
          aria-label={t('digitalPayments.simulator.scenarioLabel')}
        >
          {safeScenarios.map((scenario, idx) => {
            const active = idx === scenarioIdx;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => handleSelectScenario(idx)}
                aria-pressed={active}
                className={`min-h-[48px] rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                  active
                    ? 'border-[#164b78] bg-[#164b78] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-[#164b78]'
                }`}
              >
                {scenario.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-zone Interactive Stage + Keypad Deck */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Simulated Payment Screen */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6 lg:col-span-6">
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#164b78] text-white">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {t('digitalPayments.simulator.recipientLabel')}
                  </p>
                  <p className="text-base font-bold text-slate-900">
                    {activeScenario.recipient}
                  </p>
                </div>
              </div>
              <span className="tabular-nums text-2xl font-extrabold text-[#164b78]">
                {activeScenario.amount}
              </span>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4 border-b border-slate-200/70 pb-2.5">
                <dt className="font-medium text-slate-600">
                  {t('digitalPayments.simulator.upiIdLabel')}
                </dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {activeScenario.upiId}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-slate-200/70 pb-2.5">
                <dt className="font-medium text-slate-600">
                  {t('digitalPayments.simulator.amountLabel')}
                </dt>
                <dd className="tabular-nums font-bold text-slate-900">
                  {activeScenario.amount}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 pb-1">
                <dt className="font-medium text-slate-600">
                  {t('digitalPayments.simulator.purposeLabel')}
                </dt>
                <dd className="font-medium text-slate-900">{activeScenario.note}</dd>
              </div>
            </dl>
          </div>

          <p className="mt-6 flex items-start gap-2 rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-600">
            <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <span>{t('digitalPayments.simulator.disclaimer')}</span>
          </p>
        </div>

        {/* Right: Practice PIN Keypad & Decision Controls */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              {t('digitalPayments.simulator.pinPrompt')}
            </p>

            {/* 4-digit PIN mask indicator */}
            <div
              className="mt-4 flex items-center justify-center gap-3"
              aria-label={`${t('digitalPayments.simulator.pinDigitsLabel')}: ${pin.length} / 4`}
            >
              {[0, 1, 2, 3].map((slot) => {
                const filled = slot < pin.length;
                return (
                  <div
                    key={slot}
                    className={`tabular-nums flex h-12 w-12 items-center justify-center rounded-xl border text-xl font-bold transition-colors ${
                      filled
                        ? 'border-[#164b78] bg-sky-50 text-[#164b78]'
                        : 'border-slate-300 bg-slate-50 text-slate-400'
                    }`}
                  >
                    {filled ? '•' : '—'}
                  </div>
                );
              })}
            </div>

            {/* Numeric keypad */}
            <div className="mx-auto mt-5 grid max-w-xs grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  disabled={outcome !== null}
                  className="tabular-nums min-h-[46px] rounded-lg border border-slate-200 bg-slate-50 text-lg font-bold text-slate-900 transition-colors hover:border-[#164b78] hover:bg-white disabled:opacity-50"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleClear}
                disabled={outcome !== null || pin.length === 0}
                className="min-h-[46px] rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-45"
              >
                {t('digitalPayments.simulator.clearPin')}
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                disabled={outcome !== null}
                className="tabular-nums min-h-[46px] rounded-lg border border-slate-200 bg-slate-50 text-lg font-bold text-slate-900 transition-colors hover:border-[#164b78] hover:bg-white disabled:opacity-50"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                disabled={outcome !== null || pin.length === 0}
                aria-label={t('digitalPayments.simulator.backspace')}
                className="flex min-h-[46px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-45"
              >
                <Delete className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            {outcome === null ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={pin.length < 4}
                  className="min-h-[46px] rounded-lg bg-[#164b78] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#113a5e] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {t('digitalPayments.simulator.verifyPayBtn')}
                </button>
                <button
                  type="button"
                  onClick={handleDecline}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-900 transition-colors hover:bg-rose-100"
                >
                  <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('digitalPayments.simulator.declineBtn')}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div
                  role="status"
                  className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed ${
                    outcome.kind === 'scam-approved'
                      ? 'border-rose-300 bg-rose-50 text-rose-950'
                      : outcome.kind === 'legit-declined'
                        ? 'border-amber-300 bg-amber-50 text-amber-950'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  }`}
                >
                  {outcome.kind === 'scam-approved' ? (
                    <ShieldAlert
                      className="mt-0.5 h-5 w-5 shrink-0 text-rose-700"
                      aria-hidden="true"
                    />
                  ) : outcome.kind === 'legit-declined' ? (
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldCheck
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <p className="font-bold">{outcome.title}</p>
                    <p className="mt-1">{outcome.body}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:border-[#164b78] hover:bg-slate-50"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>{t('digitalPayments.simulator.resetBtn')}</span>
                  </button>

                  {!simCompleted && (
                    <button
                      type="button"
                      onClick={() => markLessonComplete('upi-simulator')}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t('digitalPayments.simulator.markDoneBtn')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Link2Off,
  Lock,
  MonitorOff,
  PhoneCall,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import type { PageId } from '../types/navigation';
import { EmergencyBanner } from '../components/EmergencyBanner';
import { LessonAudioControls } from '../components/LessonAudioControls';
import { SafeImage } from '../components/SafeImage';
import { SafetyQuiz } from '../components/SafetyQuiz';
import { ScamLibrary } from '../components/ScamLibrary';

interface CyberSafetyPageProps {
  onNavigate: (page: PageId) => void;
}

const CYBER_IMAGE = '/src/assets/images/cyber_safety_shield_1797217855224.jpg';

export function CyberSafetyPage({ onNavigate }: CyberSafetyPageProps) {
  const { t } = useTranslation();
  const [alertOpen, setAlertOpen] = useState(false);
  const [activeTipIdx, setActiveTipIdx] = useState<number | null>(null);

  const safetyTips = t('dashboard.safetyTips', {
    returnObjects: true
  }) as { title: string; desc: string }[];

  const demoChecklist = t('cyberSafety.demoChecklist', {
    returnObjects: true
  }) as string[];

  const processSteps = t('cyberSafety.processSteps', {
    returnObjects: true
  }) as { num: string; title: string; desc: string }[];

  const tipIcons = [Lock, ShieldAlert, Link2Off, PhoneCall, MonitorOff];

  return (
    <div className="space-y-14 pb-0">
      <div className="mx-auto max-w-6xl space-y-12 px-4 pt-10 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#164b78] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('common.backToHome')}</span>
        </button>

        {/* Intro Hero */}
        <section className="grid items-stretch gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-bold text-rose-700">
              {t('cyberSafety.kicker')}
            </p>
            <h1 className="headline-balance mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
              {t('cyberSafety.title')}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              {t('cyberSafety.subtitle')}
            </p>

            <h2 className="mt-7 text-lg font-bold text-slate-900">
              {t('cyberSafety.rulesTitle')}
            </h2>
            <div className="mt-3">
              <LessonAudioControls
                lessonId="cyber-safety-rules"
                title={t('cyberSafety.rulesTitle')}
                summary={t('cyberSafety.subtitle')}
                steps={
                  Array.isArray(safetyTips)
                    ? safetyTips.map((tip) => `${tip.title}. ${tip.desc}`)
                    : []
                }
                compact
                onActiveStepChange={setActiveTipIdx}
              />
            </div>
            <ul className="mt-3 space-y-2.5">
              {Array.isArray(safetyTips) &&
                safetyTips.map((tip, idx) => {
                  const Icon = tipIcons[idx % tipIcons.length];
                  return (
                    <li
                      key={tip.title}
                      className={`flex items-start gap-3 rounded-lg px-2.5 py-2 transition-colors ${
                        activeTipIdx === idx ? 'bg-sky-50' : ''
                      }`}
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#164b78]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <strong className="text-sm font-bold text-slate-900">
                          {tip.title}
                        </strong>
                        <p className="text-sm text-slate-600">{tip.desc}</p>
                      </div>
                    </li>
                  );
                })}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <SafeImage
                src={CYBER_IMAGE}
                alt={t('cyberSafety.imgAlt')}
                fallbackTitle={t('cyberSafety.title')}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Cross-link to Phase 5 Verified Cyber Safety Alerts Dashboard */}
        <section className="flex flex-col gap-4 rounded-2xl border border-rose-200 bg-rose-50/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-800">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                {t('cyberAlerts.title')}
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                {t('cyberAlerts.crossLinkDesc')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('cyber-alerts')}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#164b78] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#113a5e]"
          >
            <span>{t('cyberAlerts.viewVerifiedAlertsCta')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>

        {/* Searchable Scam Library */}
        <ScamLibrary />

        {/* Interactive Safety Quiz */}
        <SafetyQuiz />

        {/* Honest Educational Advisory Workflow Demo (Preserved from original app) */}
        <section
          aria-labelledby="demo-notice-heading"
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10"
        >
          <div className="grid items-center gap-8 rounded-xl bg-[#164b78] p-6 text-white sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2
                id="demo-notice-heading"
                className="headline-balance text-2xl font-bold text-white sm:text-3xl"
              >
                {t('cyberSafety.demoNoticeTitle')}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-100 sm:text-base">
                {t('cyberSafety.demoNoticeDesc')}
              </p>

              <button
                type="button"
                onClick={() => setAlertOpen((prev) => !prev)}
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-[#164b78] transition-colors hover:bg-slate-100"
              >
                <span>
                  {alertOpen
                    ? t('cyberSafety.demoToggleHide')
                    : t('cyberSafety.demoToggleShow')}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl bg-white p-5 text-slate-900 lg:col-span-7">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <span className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <ShieldCheck
                    className="h-4 w-4 text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>{t('cyberSafety.demoHead')}</span>
                </span>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                  {t('common.demoLabel')}
                </span>
              </div>

              <div className="pt-4">
                <p className="text-xs font-bold text-rose-700">
                  {t('cyberSafety.demoCategory')}
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {t('cyberSafety.demoTitle')}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {t('cyberSafety.demoBody')}
                </p>

                {alertOpen && (
                  <div className="mt-4 rounded-lg bg-slate-50 p-4">
                    <p className="text-xs font-bold text-slate-900">
                      {t('cyberSafety.demoChecklistTitle')}
                    </p>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-700">
                      {Array.isArray(demoChecklist) &&
                        demoChecklist.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <BadgeCheck
                      className="h-4 w-4 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>{t('cyberSafety.demoFootLeft')}</span>
                  </span>
                  <span>{t('cyberSafety.demoFootRight')}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.isArray(processSteps) &&
              processSteps.map((step) => (
                <div
                  key={step.num}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <span className="tabular-nums flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-600">{step.desc}</p>
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>

      <EmergencyBanner />
    </div>
  );
}

import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Circle,
  Globe2,
  Headphones,
  Landmark,
  Link2Off,
  Lock,
  Mic,
  MonitorOff,
  PhoneCall,
  PlayCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import type { LessonItem, PageId } from '../types/navigation';
import { EmergencyBanner } from '../components/EmergencyBanner';
import { HomeAlertNotificationBanner } from '../components/HomeAlertNotificationBanner';
import { SafeImage } from '../components/SafeImage';
import { TopicCard } from '../components/TopicCard';

interface HomeDashboardProps {
  onNavigate: (page: PageId) => void;
  onOpenListenMode: () => void;
  onOpenAlert: (alertId: string) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_financial_safety_1797217838104.jpg';

export function HomeDashboard({
  onNavigate,
  onOpenListenMode,
  onOpenAlert
}: HomeDashboardProps) {
  const { t } = useTranslation();
  const { currentLanguage, languages, changeLanguage } = usePreferences();
  const {
    totalTrackable,
    completedCount,
    progressPercent,
    isCompleted,
    toggleLessonComplete,
    resetProgress
  } = useProgress();

  const trustPoints = t('welcome.trustPoints', {
    returnObjects: true
  }) as string[];

  const safetyTips = t('dashboard.safetyTips', {
    returnObjects: true
  }) as { title: string; desc: string }[];

  const bankingLessons = t('banking.lessons', {
    returnObjects: true
  }) as LessonItem[];
  const finLitLessons = t('financialLiteracy.lessons', {
    returnObjects: true
  }) as LessonItem[];

  const safeBankingLessons = Array.isArray(bankingLessons) ? bankingLessons : [];
  const safeFinLitLessons = Array.isArray(finLitLessons) ? finLitLessons : [];

  const trackableModules: { id: string; label: string; page: PageId }[] = [
    ...safeBankingLessons.map((lesson) => ({
      id: lesson.id,
      label: lesson.title,
      page: 'banking' as PageId
    })),
    {
      id: 'upi-simulator',
      label: t('digitalPayments.simulator.title'),
      page: 'digital-payments'
    },
    ...safeFinLitLessons.map((lesson) => ({
      id: lesson.id,
      label: lesson.title,
      page: 'financial-literacy' as PageId
    })),
    {
      id: 'banking-quiz',
      label: t('cyberSafety.quizTabs.banking'),
      page: 'cyber-safety'
    },
    {
      id: 'cyber-quiz',
      label: t('cyberSafety.quizTabs.cyber'),
      page: 'cyber-safety'
    }
  ];

  const moduleCards: {
    id: PageId;
    key:
      | 'banking'
      | 'digitalPayments'
      | 'financialLiteracy'
      | 'cyberSafety'
      | 'learnToEarn'
      | 'watchAndLearn';
    icon: typeof Landmark;
    toneClass: string;
  }[] = [
    {
      id: 'banking',
      key: 'banking',
      icon: Landmark,
      toneClass: 'bg-sky-50 text-[#164b78]'
    },
    {
      id: 'digital-payments',
      key: 'digitalPayments',
      icon: Smartphone,
      toneClass: 'bg-emerald-50 text-emerald-700'
    },
    {
      id: 'financial-literacy',
      key: 'financialLiteracy',
      icon: Wallet,
      toneClass: 'bg-amber-50 text-amber-800'
    },
    {
      id: 'cyber-safety',
      key: 'cyberSafety',
      icon: ShieldCheck,
      toneClass: 'bg-rose-50 text-rose-700'
    },
    {
      id: 'learn-to-earn',
      key: 'learnToEarn',
      icon: Briefcase,
      toneClass: 'bg-indigo-50 text-indigo-700'
    },
    {
      id: 'watch-and-learn',
      key: 'watchAndLearn',
      icon: PlayCircle,
      toneClass: 'bg-teal-50 text-teal-700'
    }
  ];

  const safetyIcons = [Lock, ShieldAlert, Link2Off, PhoneCall, MonitorOff];

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const quickActions = [
    {
      id: 'learnBanking',
      icon: Landmark,
      tone: 'bg-sky-50 text-[#164b78]',
      action: () => onNavigate('banking')
    },
    {
      id: 'understandUpi',
      icon: Smartphone,
      tone: 'bg-emerald-50 text-emerald-700',
      action: () => onNavigate('digital-payments')
    },
    {
      id: 'identifyFraud',
      icon: AlertTriangle,
      tone: 'bg-amber-50 text-amber-800',
      action: () => onNavigate('cyber-safety')
    },
    {
      id: 'emergencyHelp',
      icon: PhoneCall,
      tone: 'bg-rose-50 text-rose-700',
      action: () => scrollToSection('emergency-help')
    },
    {
      id: 'chooseLanguage',
      icon: Globe2,
      tone: 'bg-slate-100 text-[#164b78]',
      action: () => scrollToSection('language-chooser')
    }
  ] as const;

  return (
    <div className="space-y-16 pb-0">
      {/* 1. Welcome Section */}
      <section
        aria-labelledby="welcome-heading"
        className="border-b border-slate-200 bg-white"
      >
        <div className="mx-auto grid max-w-6xl items-stretch gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-bold text-emerald-700">
              {t('welcome.kicker')}
            </p>
            <h1
              id="welcome-heading"
              className="headline-balance mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl"
            >
              {t('welcome.title')}
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-600">
              {t('welcome.subtitle')}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenListenMode}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-[#164b78] px-6 py-3.5 text-base font-bold text-white shadow-sm transition-colors duration-150 hover:bg-[#113a5e]"
              >
                <Headphones className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t('listenMode.launchBtn')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('voice-assistant')}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 border-emerald-700 bg-emerald-50 px-5 py-3 text-base font-bold text-emerald-900 transition-colors duration-150 hover:bg-emerald-100"
              >
                <Mic className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>{t('nav.saathi')}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-base font-bold text-white shadow-sm transition-colors duration-150 hover:bg-emerald-700"
              >
                <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t('nav.dashboard', { defaultValue: 'My Dashboard' })}</span>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('learning-modules')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-800 transition-colors duration-150 hover:border-[#164b78] hover:bg-slate-50"
              >
                <BookOpen
                  className="h-5 w-5 shrink-0 text-[#164b78]"
                  aria-hidden="true"
                />
                <span>{t('welcome.startLearning')}</span>
              </button>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-5">
              {Array.isArray(trustPoints) &&
                trustPoints.map((point) => (
                  <span
                    key={point}
                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-700"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </span>
                ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              <SafeImage
                src={HERO_IMAGE}
                alt={t('welcome.heroAlt')}
                fallbackTitle={t('welcome.title')}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Verified Cyber Safety Alert Notification Banner */}
      <HomeAlertNotificationBanner
        onOpenAlert={onOpenAlert}
        onViewAllAlerts={() => onNavigate('cyber-alerts')}
      />

      {/* 2. Quick Access Section */}
      <section aria-labelledby="quick-access-heading" className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6">
          <p className="text-sm font-bold text-emerald-700">
            {t('dashboard.quickKicker')}
          </p>
          <h2
            id="quick-access-heading"
            className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            {t('dashboard.quickTitle')}
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="flex min-h-[76px] items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-4 text-left transition-all duration-150 hover:border-[#164b78]/40 hover:shadow-sm"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.tone}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-900">
                    {t(`dashboard.quickItems.${item.id}.title`)}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-600">
                    {t(`dashboard.quickItems.${item.id}.desc`)}
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Persistent Learning Progress Checklist */}
      <section
        id="learning-progress"
        aria-labelledby="progress-heading"
        className="mx-auto max-w-6xl px-4 sm:px-6"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-emerald-700">
                {t('progress.kicker')}
              </p>
              <h2
                id="progress-heading"
                className="headline-balance mt-1 text-2xl font-bold text-slate-900 sm:text-3xl"
              >
                {t('progress.title')}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                {t('progress.subtitle')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="text-right">
                <p className="tabular-nums text-2xl font-extrabold text-[#164b78]">
                  {completedCount} {t('progress.ofLabel')} {totalTrackable}
                </p>
                <p className="text-xs font-medium text-slate-600">
                  {t('progress.lessonsLabel')} ({progressPercent}%)
                </p>
              </div>

              <button
                type="button"
                onClick={resetProgress}
                disabled={completedCount === 0}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-[#164b78] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t('progress.resetBtn')}</span>
              </button>
            </div>
          </div>

          <div
            role="progressbar"
            aria-valuenow={completedCount}
            aria-valuemin={0}
            aria-valuemax={totalTrackable}
            aria-label={t('progress.kicker')}
            className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {trackableModules.map((mod) => {
              const done = isCompleted(mod.id);
              return (
                <div
                  key={mod.id}
                  className={`flex min-h-[60px] items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                    done
                      ? 'border-emerald-300 bg-emerald-50/70'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleLessonComplete(mod.id)}
                    aria-pressed={done}
                    aria-label={`${mod.label} — ${
                      done ? t('progress.completedBadge') : t('progress.markComplete')
                    }`}
                    className="flex min-h-[40px] flex-1 items-center gap-2 text-left"
                  >
                    {done ? (
                      <CheckCircle2
                        className="h-5 w-5 shrink-0 text-emerald-700"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="h-5 w-5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`text-xs font-semibold leading-snug ${
                        done ? 'text-emerald-950' : 'text-slate-800'
                      }`}
                    >
                      {mod.label}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate(mod.page)}
                    aria-label={`${t('common.learnMore')}: ${mod.label}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white hover:text-[#164b78]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Main Dashboard Cards (6 Core Modules) */}
      <section
        id="learning-modules"
        aria-labelledby="modules-heading"
        className="mx-auto max-w-6xl px-4 sm:px-6"
      >
        <div className="mb-8 max-w-2xl">
          <p className="text-sm font-bold text-emerald-700">
            {t('dashboard.modulesKicker')}
          </p>
          <h2
            id="modules-heading"
            className="headline-balance mt-1 text-2xl font-bold text-slate-900 sm:text-3xl"
          >
            {t('dashboard.modulesTitle')}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-slate-600">
            {t('dashboard.modulesDesc')}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {moduleCards.map((card) => (
            <TopicCard
              key={card.id}
              icon={card.icon}
              toneClass={card.toneClass}
              meta={t(`dashboard.cards.${card.key}.meta`)}
              title={t(`dashboard.cards.${card.key}.title`)}
              description={t(`dashboard.cards.${card.key}.desc`)}
              actionLabel={t('common.learnMore')}
              onSelect={() => onNavigate(card.id)}
            />
          ))}
        </div>
      </section>

      {/* 4. Cyber Safety Awareness Section */}
      <section
        aria-labelledby="safety-awareness-heading"
        className="mx-auto max-w-6xl px-4 sm:px-6"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-rose-700">
                {t('dashboard.safetyKicker')}
              </p>
              <h2
                id="safety-awareness-heading"
                className="headline-balance mt-1 text-2xl font-bold text-slate-900 sm:text-3xl"
              >
                {t('dashboard.safetyTitle')}
              </h2>
              <p className="mt-2 text-base leading-relaxed text-slate-600">
                {t('dashboard.safetyDesc')}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('cyber-alerts')}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-5 py-2.5 text-sm font-bold text-rose-900 transition-colors hover:bg-rose-100"
              >
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('cyberAlerts.viewVerifiedAlertsCta')}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('cyber-safety')}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#164b78] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#113a5e]"
              >
                <span>{t('dashboard.safetyAction')}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.isArray(safetyTips) &&
              safetyTips.map((tip, idx) => {
                const Icon = safetyIcons[idx % safetyIcons.length];
                return (
                  <div
                    key={tip.title}
                    className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#164b78] shadow-xs">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {tip.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {tip.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </section>

      {/* 5. Multilingual Selector Strip */}
      <section
        id="language-chooser"
        aria-labelledby="lang-strip-heading"
        className="mx-auto max-w-6xl px-4 sm:px-6"
      >
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-emerald-800">
                {t('dashboard.langStripKicker')}
              </p>
              <h2
                id="lang-strip-heading"
                className="mt-1 text-2xl font-bold text-slate-900"
              >
                {t('dashboard.langStripTitle')}
              </h2>
              <p className="mt-1 text-base text-slate-700">
                {t('dashboard.langStripDesc')}
              </p>
            </div>

            <div className="shrink-0 text-sm font-semibold text-emerald-900">
              {t('dashboard.activeIndicator')}:{' '}
              <span className="underline">{currentLanguage.nativeName}</span>
            </div>
          </div>

          <div
            className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
            role="group"
            aria-label={t('common.languageLabel')}
          >
            {languages.map((lang) => {
              const isSelected = lang.code === currentLanguage.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => changeLanguage(lang.code)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[72px] flex-col items-start justify-between rounded-xl border p-3.5 text-left transition-all duration-150 ${
                    isSelected
                      ? 'border-[#164b78] bg-[#164b78] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-[#164b78]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold ${
                        isSelected ? 'text-emerald-200' : 'text-slate-500'
                      }`}
                    >
                      {lang.scriptBadge}
                    </span>
                    {isSelected && (
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-300"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div>
                    <span className="block text-base font-bold">
                      {lang.nativeName}
                    </span>
                    <span
                      className={`block text-xs ${
                        isSelected ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      {lang.englishName}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Emergency Cyber Fraud Helpline */}
      <EmergencyBanner />
    </div>
  );
}

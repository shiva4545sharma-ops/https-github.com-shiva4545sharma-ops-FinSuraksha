import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Award,
  Bell,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  Globe2,
  Home,
  Landmark,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mic,
  PhoneCall,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  Trophy,
  User,
  Wallet,
  X,
  Zap
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import { BUILT_IN_VIDEO_CATALOG } from '../data/videoCatalog';
import {
  fetchPublicAlerts,
  getAlertLocalizedContent,
  mergeAlertsCatalog
} from '../services/cyberAlertsService';
import type { AlertFeedResponse, CyberAlertRecord } from '../types/cyberAlerts';
import type { PageId } from '../types/navigation';

interface LearningDashboardPageProps {
  onNavigate: (page: PageId) => void;
  onOpenAlert: (alertId: string) => void;
}

type ExploreTab =
  | 'all'
  | 'banking'
  | 'digital-payments'
  | 'budgeting'
  | 'cyber-safety'
  | 'saved';

interface DashboardModuleCard {
  id: string;
  title: string;
  category: Exclude<ExploreTab, 'all' | 'saved'>;
  duration: string;
  page: PageId;
  kind: 'lesson' | 'video' | 'quiz';
}

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const SKILL_META = {
  banking: {
    label: 'Banking Basics',
    icon: Landmark,
    bar: 'bg-[#164b78]',
    pill: 'bg-sky-50 text-[#164b78] border-sky-200'
  },
  'digital-payments': {
    label: 'Digital Payments & UPI',
    icon: Smartphone,
    bar: 'bg-emerald-600',
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  budgeting: {
    label: 'Saving & Budgeting',
    icon: Wallet,
    bar: 'bg-amber-500',
    pill: 'bg-amber-50 text-amber-900 border-amber-200'
  },
  'cyber-safety': {
    label: 'Fraud & Cyber Safety',
    icon: ShieldCheck,
    bar: 'bg-rose-600',
    pill: 'bg-rose-50 text-rose-800 border-rose-200'
  }
} as const;

const QUIZ_LABELS: Record<string, string> = {
  'banking-quiz': 'Banking Safety Quiz',
  'cyber-quiz': 'Cyber Fraud Safety Quiz'
};

export function LearningDashboardPage({
  onNavigate,
  onOpenAlert
}: LearningDashboardPageProps) {
  const { t } = useTranslation();
  const { currentLanguage, languages, changeLanguage } = usePreferences();
  const {
    completedCount,
    totalTrackable,
    completedVideoLessons,
    videoCompletedCount,
    savedVideoIds,
    savedVideoCount,
    quizScores,
    averageQuizPercent,
    progressPercent,
    streakDays,
    weekActivity,
    xpPoints,
    level,
    xpIntoLevel,
    xpForNextLevel,
    fraudAwarenessLevel,
    fraudAwarenessPercent,
    skillsProgress,
    profile,
    isCompleted,
    isVideoCompleted,
    toggleSaveVideo,
    saveLearnerProfile,
    signOutLearnerProfile,
    resetProgress
  } = useProgress();

  const [exploreTab, setExploreTab] = useState<ExploreTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [alerts, setAlerts] = useState<CyberAlertRecord[]>(() =>
    mergeAlertsCatalog(null, false)
  );

  // Optional sign-in / profile modal
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [nameInput, setNameInput] = useState(profile?.displayName ?? '');
  const [emailInput, setEmailInput] = useState(profile?.email ?? '');
  const [alertPref, setAlertPref] = useState(profile?.alertNotifications ?? true);
  const [reminderPref, setReminderPref] = useState(profile?.learningReminders ?? false);

  useEffect(() => {
    let active = true;
    void fetchPublicAlerts()
      .then((feed: AlertFeedResponse) => {
        if (!active) return;
        setAlerts(mergeAlertsCatalog(feed, false));
      })
      .catch(() => {
        // Keep built-in empty/seed alerts gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  const allModules: DashboardModuleCard[] = useMemo(
    () => [
      {
        id: 'savings-account',
        title: 'Savings Account Basics',
        category: 'banking',
        duration: '3 min',
        page: 'banking',
        kind: 'lesson'
      },
      {
        id: 'account-opening',
        title: 'Opening a Bank Account',
        category: 'banking',
        duration: '4 min',
        page: 'banking',
        kind: 'lesson'
      },
      {
        id: 'kyc-basics',
        title: 'KYC Documents Guide',
        category: 'banking',
        duration: '3 min',
        page: 'banking',
        kind: 'lesson'
      },
      {
        id: 'atm-debit',
        title: 'ATM & Debit Card Safety',
        category: 'banking',
        duration: '3 min',
        page: 'banking',
        kind: 'lesson'
      },
      {
        id: 'upi-simulator',
        title: 'UPI Practice Simulator',
        category: 'digital-payments',
        duration: '4 min',
        page: 'digital-payments',
        kind: 'lesson'
      },
      {
        id: 'family-budget',
        title: 'Family Budget Planner',
        category: 'budgeting',
        duration: '4 min',
        page: 'financial-literacy',
        kind: 'lesson'
      },
      {
        id: 'emergency-fund',
        title: 'Building an Emergency Fund',
        category: 'budgeting',
        duration: '3 min',
        page: 'financial-literacy',
        kind: 'lesson'
      },
      {
        id: 'loan-terms',
        title: 'Understanding Loans & EMI',
        category: 'budgeting',
        duration: '4 min',
        page: 'financial-literacy',
        kind: 'lesson'
      },
      {
        id: 'banking-quiz',
        title: 'Banking Safety Quiz',
        category: 'banking',
        duration: '3 min',
        page: 'cyber-safety',
        kind: 'quiz'
      },
      {
        id: 'cyber-quiz',
        title: 'Cyber Fraud Safety Quiz',
        category: 'cyber-safety',
        duration: '3 min',
        page: 'cyber-safety',
        kind: 'quiz'
      },
      ...BUILT_IN_VIDEO_CATALOG.map((video) => ({
        id: video.id,
        title: video.localized.en.title,
        category: (
          video.category === 'upi-digital-payments'
            ? 'digital-payments'
            : video.category === 'saving-budgeting' || video.category === 'financial-literacy'
              ? 'budgeting'
              : video.category === 'cyber-fraud-awareness' || video.category === 'online-banking-safety'
                ? 'cyber-safety'
                : 'banking'
        ) as Exclude<ExploreTab, 'all' | 'saved'>,
        duration: video.duration,
        page: 'watch-and-learn' as PageId,
        kind: 'video' as const
      }))
    ],
    []
  );

  const isModuleDone = (mod: DashboardModuleCard) =>
    mod.kind === 'video' ? isVideoCompleted(mod.id) : isCompleted(mod.id);

  const nextModule =
    allModules.find((m) => !isModuleDone(m)) ?? allModules[0];

  const totalItems = totalTrackable + BUILT_IN_VIDEO_CATALOG.length;
  const totalDone = completedCount + Math.min(videoCompletedCount, BUILT_IN_VIDEO_CATALOG.length);
  const overallPercent = totalItems > 0 ? Math.round((totalDone / totalItems) * 100) : 0;

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allModules.filter((mod) => {
      if (exploreTab === 'saved') {
        if (!savedVideoIds.includes(mod.id)) return false;
      } else if (exploreTab !== 'all' && mod.category !== exploreTab) {
        return false;
      }
      if (q && !mod.title.toLowerCase().includes(q) && !mod.category.includes(q)) {
        return false;
      }
      return true;
    });
  }, [allModules, exploreTab, savedVideoIds, searchQuery]);

  const savedVideos = BUILT_IN_VIDEO_CATALOG.filter((v) =>
    savedVideoIds.includes(v.id)
  );

  const quizScoreList = Object.entries(quizScores).map(([id, record]) => {
    const videoMatch = BUILT_IN_VIDEO_CATALOG.find((v) => v.id === id);
    return {
      id,
      title: QUIZ_LABELS[id] ?? videoMatch?.localized.en.title ?? id,
      score: record.score,
      total: record.total,
      pct: Math.round((record.score / record.total) * 100)
    };
  });

  const levelPct = Math.min(100, Math.round((xpIntoLevel / xpForNextLevel) * 100));

  const dailyQuests = [
    {
      id: 'quest-lesson',
      label: 'Complete 1 learning module',
      done: totalDone > 0,
      progress: `${Math.min(totalDone, 1)}/1`
    },
    {
      id: 'quest-quiz',
      label: 'Score a safety quiz',
      done: quizScoreList.length > 0,
      progress: `${Math.min(quizScoreList.length, 1)}/1`
    },
    {
      id: 'quest-save',
      label: 'Save a video to watch later',
      done: savedVideoCount > 0,
      progress: `${Math.min(savedVideoCount, 1)}/1`
    }
  ];

  const handleOpenProfile = () => {
    setNameInput(profile?.displayName ?? '');
    setEmailInput(profile?.email ?? '');
    setAlertPref(profile?.alertNotifications ?? true);
    setReminderPref(profile?.learningReminders ?? false);
    setProfileModalOpen(true);
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    saveLearnerProfile({
      displayName: nameInput,
      email: emailInput,
      alertNotifications: alertPref,
      learningReminders: reminderPref
    });
    setProfileModalOpen(false);
  };

  const greetingName = profile?.displayName ?? 'Guest Learner';

  const tabOptions: { id: ExploreTab; label: string; activeClass: string }[] = [
    {
      id: 'all',
      label: 'All Topics',
      activeClass: 'border-slate-900 bg-slate-900 text-white'
    },
    {
      id: 'banking',
      label: 'Banking',
      activeClass: 'border-[#164b78] bg-sky-100 text-[#164b78]'
    },
    {
      id: 'digital-payments',
      label: 'UPI & Payments',
      activeClass: 'border-emerald-700 bg-emerald-100 text-emerald-900'
    },
    {
      id: 'budgeting',
      label: 'Savings & Budget',
      activeClass: 'border-amber-600 bg-amber-100 text-amber-950'
    },
    {
      id: 'cyber-safety',
      label: 'Cyber Safety',
      activeClass: 'border-rose-600 bg-rose-100 text-rose-900'
    },
    {
      id: 'saved',
      label: `Saved (${savedVideoCount})`,
      activeClass: 'border-indigo-700 bg-indigo-100 text-indigo-900'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-slate-50 to-emerald-50/60 py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* LEFT RAIL: Profile, Quick Links & Language */}
          <aside className="space-y-4 lg:col-span-3">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#164b78] text-white">
                  <User className="h-6 w-6" aria-hidden="true" />
                  <span className="absolute -bottom-1 -right-1 rounded-full bg-fuchsia-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    Lv.{level}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">
                    {profile ? 'Welcome back,' : 'Learning as Guest'}
                  </p>
                  <p className="truncate text-base font-extrabold text-slate-900">
                    {greetingName}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                {profile
                  ? 'Progress & preferences are saved locally on this device.'
                  : 'No login required! Browse everything freely, or save an optional profile on this device.'}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleOpenProfile}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#164b78] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#113a5e]"
                >
                  {profile ? (
                    <>
                      <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Profile & Alerts</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Optional Sign In</span>
                    </>
                  )}
                </button>
                {profile && (
                  <button
                    type="button"
                    onClick={signOutLearnerProfile}
                    aria-label="Sign out"
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-rose-400 hover:text-rose-700"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Sidebar Nav */}
            <nav
              aria-label="Dashboard navigation"
              className="rounded-3xl border border-slate-200 bg-white p-3 shadow-xs"
            >
              {[
                { id: 'dashboard' as PageId, label: 'My Dashboard', icon: LayoutDashboard },
                { id: 'home' as PageId, label: t('nav.home'), icon: Home },
                { id: 'watch-and-learn' as PageId, label: t('nav.watchAndLearn'), icon: Play },
                { id: 'cyber-alerts' as PageId, label: t('nav.cyberAlerts'), icon: ShieldAlert },
                { id: 'voice-assistant' as PageId, label: t('nav.saathi'), icon: Mic }
              ].map((item) => {
                const Icon = item.icon;
                const active = item.id === 'dashboard';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold transition-colors ${
                      active
                        ? 'bg-sky-50 text-[#164b78]'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Preferred Language Switcher */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Globe2 className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
                <span>Preferred Language</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                22 Eighth Schedule languages + English
              </p>
              <select
                aria-label="Preferred language"
                value={currentLanguage.code}
                onChange={(e) =>
                  changeLanguage(e.target.value as typeof currentLanguage.code)
                }
                className="mt-3 min-h-[44px] w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.englishName})
                  </option>
                ))}
              </select>
            </div>

            {/* Always-Free Emergency Help */}
            <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-rose-800">
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>Emergency Fraud Help</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-rose-900">
                Available anytime without login. Lost money to fraud? Call immediately:
              </p>
              <a
                href="tel:1930"
                className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-rose-700 px-3 py-2 text-sm font-extrabold text-white hover:bg-rose-800"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>Call 1930</span>
              </a>
            </div>
          </aside>

          {/* CENTER COLUMN: Active Track, Search, Explore & Skills */}
          <main className="space-y-6 lg:col-span-6">
            {/* Hero Progress Banner (Fingo-style) */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                    Personal Learning Dashboard
                  </p>
                  <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                    You completed <span className="text-[#164b78]">{totalDone}</span> of{' '}
                    {totalItems} modules
                  </h1>
                </div>
                <span className="rounded-2xl bg-emerald-50 px-3.5 py-2 text-lg font-extrabold tabular-nums text-emerald-800">
                  {overallPercent}%
                </span>
              </div>

              {nextModule && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-sm font-medium text-slate-600">
                    Continue with
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(nextModule.page)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-extrabold text-white shadow-xs transition-colors hover:bg-emerald-700"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{nextModule.title}</span>
                  </button>
                </div>
              )}

              <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${overallPercent}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                <span>
                  Core lessons: {completedCount}/{totalTrackable} ({progressPercent}%)
                  · Videos: {completedVideoLessons.length}/{BUILT_IN_VIDEO_CATALOG.length}
                </span>
                <button
                  type="button"
                  onClick={resetProgress}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </section>

            {/* Search & Explore Track Pills */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search lessons, quizzes, videos..."
                    aria-label="Search learning modules"
                    className="min-h-[44px] w-full rounded-2xl border border-slate-300 bg-slate-50 py-2 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <h2 className="mt-5 text-lg font-extrabold text-slate-900">Explore</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {tabOptions.map((tab) => {
                  const active = exploreTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setExploreTab(tab.id)}
                      aria-pressed={active}
                      className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
                        active
                          ? tab.activeClass
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Visual Learning Cards Grid */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {filteredModules.slice(0, 6).map((mod) => {
                  const done = isModuleDone(mod);
                  const saved = mod.kind === 'video' && savedVideoIds.includes(mod.id);
                  const meta = SKILL_META[mod.category];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={mod.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-4 transition-all hover:border-[#164b78]/40 hover:bg-white hover:shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                          <svg
                            className="absolute inset-0 h-12 w-12 -rotate-90"
                            viewBox="0 0 48 48"
                            aria-hidden="true"
                          >
                            <circle
                              cx="24"
                              cy="24"
                              r="20"
                              fill="none"
                              stroke="#e2e8f0"
                              strokeWidth="4"
                            />
                            <circle
                              cx="24"
                              cy="24"
                              r="20"
                              fill="none"
                              stroke={done ? '#10b981' : '#94a3b8'}
                              strokeWidth="4"
                              strokeLinecap="round"
                              strokeDasharray={`${Math.PI * 40}`}
                              strokeDashoffset={done ? 0 : Math.PI * 40 * 0.72}
                            />
                          </svg>
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-full border ${meta.pill}`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {mod.kind === 'video' && (
                            <button
                              type="button"
                              onClick={() => toggleSaveVideo(mod.id)}
                              aria-label={saved ? 'Remove saved video' : 'Save video'}
                              className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                                saved
                                  ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                                  : 'border-slate-200 bg-white text-slate-400 hover:text-indigo-700'
                              }`}
                            >
                              <Bookmark
                                className={`h-4 w-4 ${saved ? 'fill-current' : ''}`}
                                aria-hidden="true"
                              />
                            </button>
                          )}
                          {done && (
                            <CheckCircle2
                              className="h-5 w-5 text-emerald-600"
                              aria-label="Completed"
                            />
                          )}
                        </div>
                      </div>

                      <div className="mt-3">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                          {mod.kind} · {mod.duration}
                        </p>
                        <h3 className="mt-0.5 text-sm font-extrabold text-slate-900">
                          {mod.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate(mod.page)}
                        className={`mt-3 min-h-[38px] w-full rounded-xl px-3 py-1.5 text-xs font-extrabold text-white transition-colors ${
                          done
                            ? 'bg-[#164b78] hover:bg-[#113a5e]'
                            : 'bg-emerald-600 hover:bg-emerald-700'
                        }`}
                      >
                        {done ? 'Review' : 'Start Here'}
                      </button>
                    </div>
                  );
                })}
                {filteredModules.length === 0 && (
                  <p className="col-span-full rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
                    {exploreTab === 'saved'
                      ? 'No saved videos yet. Open Watch & Learn and tap Save on any video!'
                      : 'No modules match your search.'}
                  </p>
                )}
              </div>
            </section>

            {/* Financial Skills Learned */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-slate-900">
                  Financial Skills Learned
                </h2>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {skillsProgress.map((skill) => {
                  const meta = SKILL_META[skill.id];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={skill.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-slate-700" aria-hidden="true" />
                          <span className="text-sm font-bold text-slate-900">
                            {meta.label}
                          </span>
                        </div>
                        <span className="text-xs font-extrabold tabular-nums text-slate-700">
                          {skill.percent}%
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${meta.bar} transition-all duration-300`}
                          style={{ width: `${skill.percent}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">
                        {skill.completed} of {skill.total} completed
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Quiz Scores & Saved Videos */}
            <div className="grid gap-6 sm:grid-cols-2">
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
                    <h2 className="text-base font-extrabold text-slate-900">
                      Quiz Scores
                    </h2>
                  </div>
                  {averageQuizPercent !== null && (
                    <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-extrabold text-amber-800">
                      Avg {averageQuizPercent}%
                    </span>
                  )}
                </div>
                {quizScoreList.length === 0 ? (
                  <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    No quizzes scored yet. Try the Cyber Fraud or Banking Safety Quiz to track your accuracy!
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {quizScoreList.map((q) => (
                      <li
                        key={q.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="truncate font-bold text-slate-800">
                          {q.title}
                        </span>
                        <span className="shrink-0 font-extrabold tabular-nums text-emerald-700">
                          {q.score}/{q.total} ({q.pct}%)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('cyber-safety')}
                  className="mt-4 w-full rounded-xl border border-slate-300 bg-white py-2 text-xs font-bold text-[#164b78] hover:border-[#164b78]"
                >
                  Take Safety Quiz
                </button>
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bookmark className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                    <h2 className="text-base font-extrabold text-slate-900">
                      Saved Videos
                    </h2>
                  </div>
                  <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-extrabold text-indigo-700">
                    {savedVideos.length}
                  </span>
                </div>
                {savedVideos.length === 0 ? (
                  <p className="mt-3 text-xs leading-relaxed text-slate-500">
                    Bookmark educational videos from Watch & Learn to review them anytime here.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {savedVideos.slice(0, 4).map((v) => (
                      <li
                        key={v.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => onNavigate('watch-and-learn')}
                          className="truncate text-left font-bold text-slate-800 hover:text-[#164b78]"
                        >
                          {v.localized.en.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaveVideo(v.id)}
                          aria-label="Remove bookmark"
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('watch-and-learn')}
                  className="mt-4 w-full rounded-xl border border-slate-300 bg-white py-2 text-xs font-bold text-[#164b78] hover:border-[#164b78]"
                >
                  Browse Videos
                </button>
              </section>
            </div>
          </main>

          {/* RIGHT RAIL: Streak, Quests, Level/XP, Fraud Awareness & Safety Alerts */}
          <aside className="space-y-5 lg:col-span-3">
            {/* Quick Stat Pills (Top Row like Fingo) */}
            <div className="flex items-center justify-around rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-xs">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-amber-600">
                <Flame className="h-4 w-4 fill-current" aria-hidden="true" />
                <span className="tabular-nums">{streakDays}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-yellow-600">
                <Zap className="h-4 w-4 fill-current" aria-hidden="true" />
                <span className="tabular-nums">{xpPoints}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-600">
                <Bookmark className="h-4 w-4 fill-current" aria-hidden="true" />
                <span className="tabular-nums">{savedVideoCount}</span>
              </div>
            </div>

            {/* Warm Orange Streak Card */}
            <div className="rounded-3xl bg-gradient-to-br from-amber-400 via-orange-400 to-orange-500 p-5 text-white shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/25">
                  <Flame className="h-7 w-7 fill-white text-white" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xl font-extrabold leading-tight">
                    {streakDays} day streak
                  </p>
                  <p className="text-xs font-medium text-white/90">
                    {streakDays > 0
                      ? 'Keep going! Complete a lesson today.'
                      : 'Complete 1 lesson to start your streak.'}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
                {WEEK_LABELS.map((day, idx) => {
                  const active = weekActivity[idx];
                  return (
                    <div key={`${day}-${idx}`} className="flex flex-col items-center gap-1">
                      <span className="text-[11px] font-bold text-white/90">{day}</span>
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full ${
                          active ? 'bg-white text-orange-500' : 'bg-white/25 text-transparent'
                        }`}
                      >
                        <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Daily Quests Card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Target className="h-4 w-4 text-amber-500" aria-hidden="true" />
                  <h2 className="text-sm font-extrabold text-slate-900">Daily Goals</h2>
                </div>
                <span className="text-xs font-bold text-emerald-700">
                  {dailyQuests.filter((q) => q.done).length}/{dailyQuests.length}
                </span>
              </div>
              <ul className="mt-3 space-y-2.5">
                {dailyQuests.map((q) => (
                  <li key={q.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          q.done ? 'text-emerald-800 line-through' : 'text-slate-700'
                        }`}
                      >
                        {q.label}
                      </span>
                      <span className="tabular-nums font-extrabold text-amber-600">
                        {q.progress}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          q.done ? 'bg-emerald-500' : 'bg-amber-400'
                        }`}
                        style={{ width: q.done ? '100%' : '15%' }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Level & XP Card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-fuchsia-600 px-2.5 py-1 text-xs font-extrabold uppercase text-white">
                  Level {level}
                </span>
                <Sparkles className="h-4 w-4 text-fuchsia-500" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-extrabold tabular-nums text-slate-900">
                {xpIntoLevel} / {xpForNextLevel} XP
              </p>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-fuchsia-500 transition-all duration-300"
                  style={{ width: `${levelPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Total earned: {xpPoints} XP
              </p>
            </div>

            {/* Fraud Awareness Level Card */}
            <div className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                <h2 className="text-sm font-extrabold text-slate-900">
                  Fraud Awareness
                </h2>
              </div>
              <p className="mt-2 text-lg font-extrabold text-emerald-800">
                {fraudAwarenessLevel}
              </p>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${fraudAwarenessPercent}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Complete Cyber Safety quiz & scam lessons to reach Cyber Defender.
              </p>
            </div>

            {/* Latest Safety Alerts Card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Latest Safety Alerts
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('cyber-alerts')}
                  className="text-xs font-bold text-[#164b78] hover:underline"
                >
                  View all
                </button>
              </div>
              {alerts.length === 0 ? (
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  No verified advisories published right now. Stay alert and verify any urgent call or link via official bank channels.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {alerts.slice(0, 3).map((alert) => {
                    const { content } = getAlertLocalizedContent(
                      alert,
                      currentLanguage.code
                    );
                    return (
                      <li key={alert.id}>
                        <button
                          type="button"
                          onClick={() => onOpenAlert(alert.id)}
                          className="w-full rounded-xl bg-slate-50 px-3 py-2 text-left text-xs font-bold text-slate-800 hover:bg-rose-50 hover:text-rose-900"
                        >
                          {content.title}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Optional Learner Profile Modal */}
      {profileModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="learner-profile-heading"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="learner-profile-heading"
                  className="text-xl font-extrabold text-slate-900"
                >
                  {profile ? 'Learner Profile & Preferences' : 'Optional Learner Profile'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Registration is completely optional. This profile stores your name, saved videos, progress, and notification preferences locally on this device (no cloud password required).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <label className="block text-xs font-bold text-slate-700">
                Display Name *
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. Aarav"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                Email (optional)
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
                />
              </label>

              <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <label className="flex cursor-pointer items-center gap-2.5 font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={alertPref}
                    onChange={(e) => setAlertPref(e.target.checked)}
                    className="h-4 w-4 accent-[#164b78]"
                  />
                  <span>Highlight latest cyber safety alerts on my dashboard</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={reminderPref}
                    onChange={(e) => setReminderPref(e.target.checked)}
                    className="h-4 w-4 accent-[#164b78]"
                  />
                  <span>Show daily learning streak reminders</span>
                </label>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Continue as Guest
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] flex-1 rounded-xl bg-[#164b78] px-4 py-2 text-sm font-bold text-white hover:bg-[#113a5e]"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Award,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Compass,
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
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Smartphone,
  Target,
  Trophy,
  User,
  Wallet,
  X,
  Zap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useProgress } from '../context/ProgressContext';
import {
  LEARNING_PATHS,
  computeRealAchievements,
  type LearningLevel
} from '../data/learningPaths';
import { BUILT_IN_VIDEO_CATALOG } from '../data/videoCatalog';
import {
  fetchPublicAlerts,
  getAlertLocalizedContent,
  mergeAlertsCatalog
} from '../services/cyberAlertsService';
import { buildPersonalizedRecommendations } from '../services/recommendationService';
import type { AlertFeedResponse, CyberAlertRecord } from '../types/cyberAlerts';
import type { PageId } from '../types/navigation';
import { AccountSettingsModal } from '../components/AccountSettingsModal';
import { AuthModal } from '../components/AuthModal';
import { translateLearningContent } from '../services/contentTranslationService';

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
  'cyber-quiz': 'Cyber Fraud Safety Quiz',
  'topic-quiz-basics': 'Basic Money Knowledge Quiz',
  'topic-quiz-savings-budgeting': 'Savings & Budgeting Quiz',
  'topic-quiz-banking': 'Banking Services Quiz',
  'topic-quiz-upi-payments': 'UPI & Digital Payments Quiz',
  'topic-quiz-online-safety': 'Online Banking Safety Quiz',
  'topic-quiz-otp-scams': 'OTP Scams & Fake Calls Quiz',
  'topic-quiz-phishing-fraud': 'Phishing & Online Fraud Quiz',
  'topic-quiz-loans-emi': 'Loans, Interest & EMI Quiz',
  'topic-quiz-govt-schemes': 'Government Schemes Quiz'
};

const LEVEL_OPTIONS: { id: LearningLevel; label: string; desc: string }[] = [
  { id: 'beginner', label: 'Beginner', desc: 'Banks, savings accounts, UPI basics & fraud signs' },
  { id: 'intermediate', label: 'Intermediate', desc: 'Digital banking, budgeting, payment safety & terms' },
  { id: 'advanced', label: 'Advanced', desc: 'Loans & interest, planning & digital security' }
];

export function LearningDashboardPage({
  onNavigate,
  onOpenAlert
}: LearningDashboardPageProps) {
  const { t } = useTranslation();
  const { user, isAuthenticated, signOut, updateProfile } = useAuth();
  const { currentLanguage, languages, changeLanguage } = usePreferences();
  const {
    completedLessons,
    completedCount,
    totalTrackable,
    completedVideoLessons,
    videoCompletedCount,
    recentlyViewedVideos,
    savedVideoIds,
    savedVideoCount,
    savedLessonIds,
    savedLessonCount,
    quizScores,
    quizHistory,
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
    learningLevel,
    interestTopics,
    setLearningLevel,
    isCompleted,
    isVideoCompleted,
    toggleSaveVideo,
    toggleSaveLesson,
    resetProgress
  } = useProgress();

  const [exploreTab, setExploreTab] = useState<ExploreTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePathId, setActivePathId] = useState<string>(LEARNING_PATHS[0].id);
  const [alerts, setAlerts] = useState<CyberAlertRecord[]>(() =>
    mergeAlertsCatalog(null, false)
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>('login');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPublicAlerts()
      .then((feed: AlertFeedResponse) => {
        if (!active) return;
        setAlerts(mergeAlertsCatalog(feed, false));
      })
      .catch(() => {
        // Keep safe empty/seed alerts gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  const allModules: DashboardModuleCard[] = useMemo(
    () => [
      { id: 'savings-account', title: 'Savings Account Basics', category: 'banking', duration: '3 min', page: 'banking', kind: 'lesson' },
      { id: 'account-opening', title: 'Opening a Bank Account', category: 'banking', duration: '4 min', page: 'banking', kind: 'lesson' },
      { id: 'kyc-basics', title: 'KYC Documents Guide', category: 'banking', duration: '3 min', page: 'banking', kind: 'lesson' },
      { id: 'atm-debit', title: 'ATM & Debit Card Safety', category: 'banking', duration: '3 min', page: 'banking', kind: 'lesson' },
      { id: 'upi-simulator', title: 'UPI Practice Simulator', category: 'digital-payments', duration: '4 min', page: 'digital-payments', kind: 'lesson' },
      { id: 'family-budget', title: 'Family Budget Planner', category: 'budgeting', duration: '4 min', page: 'financial-literacy', kind: 'lesson' },
      { id: 'emergency-fund', title: 'Building an Emergency Fund', category: 'budgeting', duration: '3 min', page: 'financial-literacy', kind: 'lesson' },
      { id: 'loan-terms', title: 'Understanding Loans & EMI', category: 'budgeting', duration: '4 min', page: 'financial-literacy', kind: 'lesson' },
      { id: 'banking-quiz', title: 'Banking Safety Quiz', category: 'banking', duration: '3 min', page: 'cyber-safety', kind: 'quiz' },
      { id: 'cyber-quiz', title: 'Cyber Fraud Safety Quiz', category: 'cyber-safety', duration: '3 min', page: 'cyber-safety', kind: 'quiz' },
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

  const [translatedLearningText, setTranslatedLearningText] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    if (currentLanguage.code === 'en') {
      setTranslatedLearningText({});
      return;
    }

    const sourceTexts = [
      ...LEARNING_PATHS.flatMap((path) => [
        path.title,
        path.subtitle,
        ...path.steps.map((step) => step.title)
      ]),
      ...allModules.map((module) => module.title)
    ];

    void translateLearningContent(sourceTexts, currentLanguage.code)
      .then(({ translations }) => {
        if (cancelled) return;
        const next: Record<string, string> = {};
        sourceTexts.forEach((source, index) => {
          next[source] = translations[index];
        });
        setTranslatedLearningText(next);
      })
      .catch(() => {
        if (!cancelled) setTranslatedLearningText({});
      });

    return () => {
      cancelled = true;
    };
  }, [currentLanguage.code, allModules]);

  const displayModules = useMemo(
    () => allModules.map((module) => ({
      ...module,
      title: translatedLearningText[module.title] || module.title
    })),
    [allModules, translatedLearningText]
  );

  const displayPaths = useMemo(
    () => LEARNING_PATHS.map((path) => ({
      ...path,
      title: translatedLearningText[path.title] || path.title,
      subtitle: translatedLearningText[path.subtitle] || path.subtitle,
      steps: path.steps.map((step) => ({
        ...step,
        title: translatedLearningText[step.title] || step.title
      }))
    })),
    [translatedLearningText]
  );

  const isModuleDone = (mod: DashboardModuleCard) =>
    mod.kind === 'video' ? isVideoCompleted(mod.id) : isCompleted(mod.id);

  const isTrackIdDone = (trackId: string) =>
    completedLessons.includes(trackId) ||
    completedVideoLessons.includes(trackId) ||
    Boolean(quizScores[trackId]);

  const nextModule = displayModules.find((m) => !isModuleDone(m)) ?? displayModules[0];
  const totalItems = totalTrackable + BUILT_IN_VIDEO_CATALOG.length;
  const totalDone = completedCount + Math.min(videoCompletedCount, BUILT_IN_VIDEO_CATALOG.length);
  const remainingItems = Math.max(0, totalItems - totalDone);
  const overallPercent = totalItems > 0 ? Math.round((totalDone / totalItems) * 100) : 0;

  const recommendations = useMemo(
    () =>
      buildPersonalizedRecommendations({
        learningLevel,
        preferredLanguage: currentLanguage.code,
        completedLessons,
        completedVideoLessons,
        savedVideoIds,
        interestTopics,
        quizScores
      }),
    [learningLevel, currentLanguage.code, completedLessons, completedVideoLessons, savedVideoIds, interestTopics, quizScores]
  );

  const achievements = useMemo(
    () =>
      computeRealAchievements({
        completedLessons,
        completedVideoLessons,
        quizScores,
        streakDays
      }),
    [completedLessons, completedVideoLessons, quizScores, streakDays]
  );

  const unlockedAchievements = achievements.filter((a) => a.unlocked).length;

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return displayModules.filter((mod) => {
      if (exploreTab === 'saved') {
        if (!savedVideoIds.includes(mod.id) && !savedLessonIds.includes(mod.id)) return false;
      } else if (exploreTab !== 'all' && mod.category !== exploreTab) {
        return false;
      }
      if (q && !mod.title.toLowerCase().includes(q) && !mod.category.includes(q)) {
        return false;
      }
      return true;
    });
  }, [displayModules, exploreTab, savedVideoIds, savedLessonIds, searchQuery]);

  const recentVideosList = recentlyViewedVideos
    .map((entry) => BUILT_IN_VIDEO_CATALOG.find((v) => v.id === entry.id))
    .filter((v): v is (typeof BUILT_IN_VIDEO_CATALOG)[number] => Boolean(v))
    .slice(0, 4);

  const savedVideos = BUILT_IN_VIDEO_CATALOG.filter((v) => savedVideoIds.includes(v.id));
  const savedLessonCards = displayModules.filter(
    (m) => m.kind !== 'video' && savedLessonIds.includes(m.id)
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

  const activePath =
    displayPaths.find((p) => p.id === activePathId) ?? displayPaths[0];
  const levelPct = Math.min(100, Math.round((xpIntoLevel / xpForNextLevel) * 100));

  const dailyQuests = [
    { id: 'quest-lesson', label: 'Complete 1 learning module', done: totalDone > 0, progress: `${Math.min(totalDone, 1)}/1` },
    { id: 'quest-quiz', label: 'Complete a topic quiz', done: quizScoreList.length > 0, progress: `${Math.min(quizScoreList.length, 1)}/1` },
    { id: 'quest-save', label: 'Save a lesson or video', done: savedVideoCount + savedLessonCount > 0, progress: `${Math.min(savedVideoCount + savedLessonCount, 1)}/1` }
  ];

  const handleLevelChange = (next: LearningLevel) => {
    setLearningLevel(next);
    if (isAuthenticated) {
      void updateProfile({ learningLevel: next }).catch(() => {});
    }
  };

  const handleLanguageChange = (nextCode: typeof currentLanguage.code) => {
    changeLanguage(nextCode);
    if (isAuthenticated) {
      void updateProfile({ preferredLanguage: nextCode }).catch(() => {});
    }
  };

  const greetingName = user?.displayName ?? 'Guest Learner';

  const tabOptions: { id: ExploreTab; label: string; activeClass: string }[] = [
    { id: 'all', label: 'All Topics', activeClass: 'border-slate-900 bg-slate-900 text-white' },
    { id: 'banking', label: 'Banking', activeClass: 'border-[#164b78] bg-sky-100 text-[#164b78]' },
    { id: 'digital-payments', label: 'UPI & Payments', activeClass: 'border-emerald-700 bg-emerald-100 text-emerald-900' },
    { id: 'budgeting', label: 'Savings & Budget', activeClass: 'border-amber-600 bg-amber-100 text-amber-950' },
    { id: 'cyber-safety', label: 'Cyber Safety', activeClass: 'border-rose-600 bg-rose-100 text-rose-900' },
    { id: 'saved', label: `Saved (${savedVideoCount + savedLessonCount})`, activeClass: 'border-indigo-700 bg-indigo-100 text-indigo-900' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-slate-50 to-emerald-50/60 py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* LEFT RAIL: Account, Quick Nav, Language & Emergency */}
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
                    {isAuthenticated ? 'Welcome back,' : 'Guest Learning Mode'}
                  </p>
                  <p className="truncate text-base font-extrabold text-slate-900">
                    {greetingName}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-600">
                {isAuthenticated
                  ? `Signed in · Level: ${learningLevel} · Syncing progress securely.`
                  : 'No login required! Learn freely as a guest, or create a free account to sync preferences.'}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {isAuthenticated ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#164b78] px-3 py-2 text-xs font-bold text-white hover:bg-[#113a5e]"
                    >
                      <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Profile & Privacy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      aria-label="Sign out"
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-rose-400 hover:text-rose-700"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthInitialTab('login');
                        setAuthModalOpen(true);
                      }}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#164b78] px-3 py-2 text-xs font-bold text-white hover:bg-[#113a5e]"
                    >
                      <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign In</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthInitialTab('register');
                        setAuthModalOpen(true);
                      }}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-xl border border-emerald-600 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                    >
                      Register
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#164b78]"
                    >
                      <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Privacy & Preferences</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <nav aria-label="Dashboard navigation" className="rounded-3xl border border-slate-200 bg-white p-3 shadow-xs">
              {[
                { id: 'dashboard' as PageId, label: t('nav.dashboard', { defaultValue: 'My Dashboard' }), icon: LayoutDashboard },
                { id: 'home' as PageId, label: t('nav.home'), icon: Home },
                { id: 'watch-and-learn' as PageId, label: t('nav.watchAndLearn'), icon: Play },
                { id: 'financial-literacy' as PageId, label: t('nav.financialLiteracy'), icon: Wallet },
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
                      active ? 'bg-sky-50 text-[#164b78]' : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Globe2 className="h-4 w-4 text-[#164b78]" aria-hidden="true" />
                <span>Preferred Language</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                22 Eighth Schedule languages + English (23 total)
              </p>
              <select
                aria-label="Preferred language"
                value={currentLanguage.code}
                onChange={(e) => handleLanguageChange(e.target.value as typeof currentLanguage.code)}
                className="mt-3 min-h-[44px] w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.englishName})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-rose-800">
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>Emergency Fraud Help</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-rose-900">
                Always free without login. Lost money to fraud? Call immediately:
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

          {/* CENTER COLUMN */}
          <main className="space-y-6 lg:col-span-6">
            {/* Hero Progress & Welcome */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                    Personalized Learning Dashboard · {currentLanguage.nativeName}
                  </p>
                  <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                    Welcome, {greetingName}! You completed{' '}
                    <span className="text-[#164b78]">{totalDone}</span> of {totalItems}
                  </h1>
                </div>
                <span className="rounded-2xl bg-emerald-50 px-3.5 py-2 text-lg font-extrabold tabular-nums text-emerald-800">
                  {overallPercent}%
                </span>
              </div>

              {nextModule && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-sm font-medium text-slate-600">Continue with</span>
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
                  Completed: {totalDone} · Remaining: {remainingItems} · Core: {completedCount}/{totalTrackable} ({progressPercent}%)
                </span>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetProgress();
                        setConfirmReset(false);
                      }}
                      className="font-bold text-rose-700 underline"
                    >
                      Confirm Reset
                    </button>
                    <button type="button" onClick={() => setConfirmReset(false)} className="text-slate-500">
                      Cancel
                    </button>
                  </span>
                )}
              </div>
            </section>

            {/* Learning Level Selector */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-900">Your Learning Level</h2>
                <span className="text-xs font-semibold text-slate-500">Change anytime</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Choose the pace that feels right for you — we never assume your level from age, income, or background.
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                {LEVEL_OPTIONS.map((opt) => {
                  const active = learningLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleLevelChange(opt.id)}
                      aria-pressed={active}
                      className={`rounded-2xl border-2 p-3.5 text-left transition-all ${
                        active
                          ? 'border-[#164b78] bg-sky-50 shadow-xs'
                          : 'border-slate-200 bg-slate-50 hover:border-[#164b78]/50'
                      }`}
                    >
                      <p className={`text-sm font-extrabold ${active ? 'text-[#164b78]' : 'text-slate-900'}`}>
                        {opt.label}
                      </p>
                      <p className="mt-1 text-xs leading-snug text-slate-600">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Personalized Educational Recommendations */}
            <section className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-slate-900">Recommended for You</h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Educational suggestions based on your level, language, quiz scores, and saved topics — never financial product promotions.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                        {rec.level} · {rec.kind}
                      </span>
                      <h3 className="mt-0.5 text-sm font-extrabold text-slate-900">{rec.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{rec.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(rec.page)}
                      className="mt-3 min-h-[36px] rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      Open {rec.kind}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* 5 Structured Learning Paths */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-slate-900">Structured Learning Paths (5)</h2>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {displayPaths.map((p) => {
                  const doneSteps = p.steps.filter((s) => isTrackIdDone(s.trackId)).length;
                  const active = p.id === activePath.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActivePathId(p.id)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                        active
                          ? 'border-[#164b78] bg-[#164b78] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#164b78]'
                      }`}
                    >
                      {p.title.replace(/^Path \d+:\s*/, '')} ({doneSteps}/{p.steps.length})
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">{activePath.title}</h3>
                    <p className="text-xs text-slate-600">{activePath.subtitle}</p>
                  </div>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-[#164b78] shadow-xs">
                    {activePath.steps.filter((s) => isTrackIdDone(s.trackId)).length}/{activePath.steps.length} done
                  </span>
                </div>
                <ol className="mt-3 space-y-2">
                  {activePath.steps.map((step, idx) => {
                    const done = isTrackIdDone(step.trackId);
                    return (
                      <li
                        key={step.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                              done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className={`truncate text-xs font-bold sm:text-sm ${done ? 'text-emerald-900' : 'text-slate-900'}`}>
                              {step.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {step.kind} · {step.duration} · {step.level}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate(step.page)}
                          className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#164b78] hover:border-[#164b78] hover:bg-white"
                        >
                          {done ? 'Review' : 'Start'}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>

            {/* Explore & Search Cards with Circular Progress Rings */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search lessons, quizzes, videos..."
                  aria-label="Search learning modules"
                  className="min-h-[44px] w-full rounded-2xl border border-slate-300 bg-slate-50 py-2 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-[#164b78] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {tabOptions.map((tab) => {
                  const active = exploreTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setExploreTab(tab.id)}
                      aria-pressed={active}
                      className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-extrabold transition-colors ${
                        active ? tab.activeClass : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {filteredModules.slice(0, 6).map((mod) => {
                  const done = isModuleDone(mod);
                  const saved = mod.kind === 'video' ? savedVideoIds.includes(mod.id) : savedLessonIds.includes(mod.id);
                  const meta = SKILL_META[mod.category];
                  const Icon = meta.icon;
                  return (
                    <div key={mod.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-4 hover:border-[#164b78]/40 hover:bg-white">
                      <div className="flex items-start justify-between gap-2">
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                          <svg className="absolute inset-0 h-12 w-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                            <circle cx="24" cy="24" r="20" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                            <circle
                              cx="24" cy="24" r="20" fill="none"
                              stroke={done ? '#10b981' : '#94a3b8'} strokeWidth="4" strokeLinecap="round"
                              strokeDasharray={`${Math.PI * 40}`}
                              strokeDashoffset={done ? 0 : Math.PI * 40 * 0.72}
                            />
                          </svg>
                          <span className={`flex h-9 w-9 items-center justify-center rounded-full border ${meta.pill}`}>
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => (mod.kind === 'video' ? toggleSaveVideo(mod.id) : toggleSaveLesson(mod.id))}
                            aria-label={saved ? 'Remove bookmark' : 'Save'}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                              saved ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-400 hover:text-indigo-700'
                            }`}
                          >
                            <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
                          </button>
                          {done && <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-label="Completed" />}
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                          {mod.kind} · {mod.duration}
                        </p>
                        <h3 className="mt-0.5 text-sm font-extrabold text-slate-900">{mod.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(mod.page)}
                        className={`mt-3 min-h-[38px] w-full rounded-xl px-3 py-1.5 text-xs font-extrabold text-white ${
                          done ? 'bg-[#164b78] hover:bg-[#113a5e]' : 'bg-emerald-600 hover:bg-emerald-700'
                        }`}
                      >
                        {done ? 'Review' : 'Start Here'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Skills + Recently Viewed Videos */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
                <h2 className="text-lg font-extrabold text-slate-900">Financial Skills Learned</h2>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {skillsProgress.map((skill) => {
                  const meta = SKILL_META[skill.id];
                  const Icon = meta.icon;
                  return (
                    <div key={skill.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-slate-700" aria-hidden="true" />
                          <span className="text-sm font-bold text-slate-900">{meta.label}</span>
                        </div>
                        <span className="text-xs font-extrabold tabular-nums text-slate-700">{skill.percent}%</span>
                      </div>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div className={`h-full rounded-full ${meta.bar}`} style={{ width: `${skill.percent}%` }} />
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">{skill.completed} of {skill.total} completed</p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recently Viewed Videos, Quiz History & Saved Items */}
            <div className="grid gap-6 sm:grid-cols-2">
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-[#164b78]" aria-hidden="true" />
                  <h2 className="text-base font-extrabold text-slate-900">Recently Viewed Videos</h2>
                </div>
                {recentVideosList.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">Videos you open in Watch & Learn will appear here.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {recentVideosList.map((v) => (
                      <li key={v.id}>
                        <button
                          type="button"
                          onClick={() => onNavigate('watch-and-learn')}
                          className="w-full truncate rounded-xl bg-slate-50 px-3 py-2 text-left text-xs font-bold text-slate-800 hover:text-[#164b78]"
                        >
                          {v.localized.en.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
                    <h2 className="text-base font-extrabold text-slate-900">Quiz Results & History</h2>
                  </div>
                  {averageQuizPercent !== null && (
                    <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-extrabold text-amber-800">
                      Avg {averageQuizPercent}%
                    </span>
                  )}
                </div>
                {quizScoreList.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">No quizzes attempted yet. Visit Financial Literacy to try 9 topic quizzes!</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {quizScoreList.slice(0, 4).map((q) => (
                      <li key={q.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                        <span className="truncate font-bold text-slate-800">{q.title}</span>
                        <span className="shrink-0 font-extrabold tabular-nums text-emerald-700">
                          {q.score}/{q.total} ({q.pct}%)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {quizHistory.length > 0 && (
                  <p className="mt-2 text-[11px] text-slate-500">Total attempts recorded: {quizHistory.length}</p>
                )}
              </section>
            </div>

            {(savedVideos.length > 0 || savedLessonCards.length > 0) && (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2">
                  <Bookmark className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                  <h2 className="text-base font-extrabold text-slate-900">Saved Lessons & Videos</h2>
                </div>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {savedLessonCards.map((l) => (
                    <li key={l.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                      <button type="button" onClick={() => onNavigate(l.page)} className="truncate font-bold text-slate-800 hover:text-[#164b78]">
                        {l.title}
                      </button>
                      <button type="button" onClick={() => toggleSaveLesson(l.id)} aria-label="Remove saved lesson" className="text-slate-400 hover:text-rose-600">
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {savedVideos.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                      <button type="button" onClick={() => onNavigate('watch-and-learn')} className="truncate font-bold text-slate-800 hover:text-[#164b78]">
                        {v.localized.en.title}
                      </button>
                      <button type="button" onClick={() => toggleSaveVideo(v.id)} aria-label="Remove saved video" className="text-slate-400 hover:text-rose-600">
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </main>

          {/* RIGHT RAIL */}
          <aside className="space-y-5 lg:col-span-3">
            <div className="flex items-center justify-around rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-xs">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-amber-600">
                <Flame className="h-4 w-4 fill-current" aria-hidden="true" />
                <span className="tabular-nums">{streakDays}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-yellow-600">
                <Zap className="h-4 w-4 fill-current" aria-hidden="true" />
                <span className="tabular-nums">{xpPoints}</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-700">
                <Award className="h-4 w-4" aria-hidden="true" />
                <span className="tabular-nums">{unlockedAchievements}</span>
              </div>
            </div>

            <div className="rounded-3xl bg-gradient-to-br from-amber-400 via-orange-400 to-orange-500 p-5 text-white shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/25">
                  <Flame className="h-7 w-7 fill-white text-white" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xl font-extrabold leading-tight">{streakDays} day streak</p>
                  <p className="text-xs font-medium text-white/90">
                    {streakDays > 0 ? 'Real activity tracked. Keep going!' : 'Finish 1 lesson to start your streak.'}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
                {WEEK_LABELS.map((day, idx) => (
                  <div key={`${day}-${idx}`} className="flex flex-col items-center gap-1">
                    <span className="text-[11px] font-bold text-white/90">{day}</span>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full ${
                        weekActivity[idx] ? 'bg-white text-orange-500' : 'bg-white/25 text-transparent'
                      }`}
                    >
                      <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                    </span>
                  </div>
                ))}
              </div>
            </div>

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
                      <span className={`font-semibold ${q.done ? 'text-emerald-800 line-through' : 'text-slate-700'}`}>
                        {q.label}
                      </span>
                      <span className="tabular-nums font-extrabold text-amber-600">{q.progress}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${q.done ? 'bg-emerald-500' : 'bg-amber-400'}`} style={{ width: q.done ? '100%' : '15%' }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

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
                <div className="h-full rounded-full bg-fuchsia-500" style={{ width: `${levelPct}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">Fraud Awareness: <strong>{fraudAwarenessLevel}</strong> ({fraudAwarenessPercent}%)</p>
            </div>

            {/* Real Achievements (No fake badges, no public leaderboards) */}
            <div className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <h2 className="text-sm font-extrabold text-slate-900">Achievements</h2>
                </div>
                <span className="text-xs font-extrabold text-emerald-700">
                  {unlockedAchievements}/{achievements.length}
                </span>
              </div>
              <ul className="mt-3 space-y-2">
                {achievements.slice(0, 6).map((a) => (
                  <li
                    key={a.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      a.unlocked ? 'border-emerald-300 bg-emerald-50 text-emerald-950' : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold">{a.title}</p>
                      <p className="truncate text-[10px] opacity-80">{a.criteriaLabel}</p>
                    </div>
                    <span className="shrink-0 font-extrabold tabular-nums">{a.progressText}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Verified Safety Alerts */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                  <h2 className="text-sm font-extrabold text-slate-900">Cyber Safety Alerts</h2>
                </div>
                <button type="button" onClick={() => onNavigate('cyber-alerts')} className="text-xs font-bold text-[#164b78] hover:underline">
                  View all
                </button>
              </div>
              {alerts.length === 0 ? (
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  No verified advisories published right now. Always verify urgent calls through official bank channels.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {alerts.slice(0, 3).map((alert) => {
                    const { content } = getAlertLocalizedContent(alert, currentLanguage.code);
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

      {authModalOpen && (
        <AuthModal initialTab={authInitialTab} onClose={() => setAuthModalOpen(false)} />
      )}
      {settingsOpen && <AccountSettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

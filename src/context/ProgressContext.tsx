import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const PROGRESS_STORAGE_KEY = 'finsuraksha_progress_v2';

export const TRACKABLE_LESSONS = [
  'savings-account',
  'account-opening',
  'kyc-basics',
  'atm-debit',
  'upi-simulator',
  'family-budget',
  'emergency-fund',
  'loan-terms',
  'banking-quiz',
  'cyber-quiz'
] as const;

export type TrackableLessonId = (typeof TRACKABLE_LESSONS)[number];

export interface QuizScoreRecord {
  score: number;
  total: number;
  updatedAt: string;
}

export interface LearnerProfile {
  displayName: string;
  email: string;
  alertNotifications: boolean;
  learningReminders: boolean;
  createdAt: string;
}

export type FraudAwarenessLevel = 'Starter' | 'Aware' | 'Vigilant' | 'Cyber Defender';

export interface SkillProgressItem {
  id: 'banking' | 'digital-payments' | 'budgeting' | 'cyber-safety';
  completed: number;
  total: number;
  percent: number;
}

interface ProgressState {
  completedLessons: string[];
  kycCheckedDocs: string[];
  completedVideoLessons: string[];
  completedAlertQuizzes: string[];
  dismissedAlertIds: string[];
  savedVideoIds: string[];
  quizScores: Record<string, QuizScoreRecord>;
  activityDates: string[];
  profile: LearnerProfile | null;
}

interface ProgressContextValue {
  completedLessons: string[];
  kycCheckedDocs: string[];
  completedVideoLessons: string[];
  completedAlertQuizzes: string[];
  dismissedAlertIds: string[];
  savedVideoIds: string[];
  quizScores: Record<string, QuizScoreRecord>;
  activityDates: string[];
  profile: LearnerProfile | null;
  totalTrackable: number;
  completedCount: number;
  videoCompletedCount: number;
  alertQuizCompletedCount: number;
  savedVideoCount: number;
  progressPercent: number;
  averageQuizPercent: number | null;
  streakDays: number;
  weekActivity: boolean[];
  xpPoints: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  fraudAwarenessLevel: FraudAwarenessLevel;
  fraudAwarenessPercent: number;
  skillsProgress: SkillProgressItem[];
  isCompleted: (id: string) => boolean;
  isVideoCompleted: (id: string) => boolean;
  isVideoSaved: (id: string) => boolean;
  isAlertQuizCompleted: (id: string) => boolean;
  isAlertDismissed: (id: string) => boolean;
  toggleLessonComplete: (id: string) => void;
  markLessonComplete: (id: string) => void;
  toggleVideoComplete: (id: string) => void;
  markVideoComplete: (id: string) => void;
  toggleSaveVideo: (id: string) => void;
  recordQuizScore: (quizId: string, score: number, total: number) => void;
  markAlertQuizComplete: (id: string) => void;
  dismissAlertBanner: (id: string) => void;
  toggleKycDoc: (docId: string) => void;
  saveLearnerProfile: (input: Omit<LearnerProfile, 'createdAt'>) => void;
  signOutLearnerProfile: () => void;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

const EMPTY_STATE: ProgressState = {
  completedLessons: [],
  kycCheckedDocs: [],
  completedVideoLessons: [],
  completedAlertQuizzes: [],
  dismissedAlertIds: [],
  savedVideoIds: [],
  quizScores: {},
  activityDates: [],
  profile: null
};

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addTodayActivity(dates: string[]): string[] {
  const today = todayIsoDate();
  if (dates.includes(today)) return dates;
  return [...dates, today].slice(-60);
}

function computeStreakDays(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  const fmt = (dt: Date) => {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  if (!set.has(fmt(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(fmt(cursor))) return 0;
  }

  let streak = 0;
  while (set.has(fmt(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function computeWeekActivity(dates: string[]): boolean[] {
  const set = new Set(dates);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  // Monday = 0 ... Sunday = 6
  const dayOffset = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOffset);

  const out: boolean[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + i);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    out.push(set.has(key));
  }
  return out;
}

function loadStoredProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProgressState>;
      const safeScores: Record<string, QuizScoreRecord> = {};
      if (parsed.quizScores && typeof parsed.quizScores === 'object') {
        for (const [k, v] of Object.entries(parsed.quizScores)) {
          if (
            v &&
            typeof v === 'object' &&
            typeof v.score === 'number' &&
            typeof v.total === 'number' &&
            v.total > 0
          ) {
            safeScores[k] = {
              score: Math.max(0, Math.min(v.score, v.total)),
              total: v.total,
              updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : new Date().toISOString()
            };
          }
        }
      }

      let safeProfile: LearnerProfile | null = null;
      if (
        parsed.profile &&
        typeof parsed.profile === 'object' &&
        typeof parsed.profile.displayName === 'string' &&
        parsed.profile.displayName.trim()
      ) {
        safeProfile = {
          displayName: parsed.profile.displayName.trim().slice(0, 60),
          email: typeof parsed.profile.email === 'string' ? parsed.profile.email.trim().slice(0, 120) : '',
          alertNotifications: Boolean(parsed.profile.alertNotifications),
          learningReminders: Boolean(parsed.profile.learningReminders),
          createdAt:
            typeof parsed.profile.createdAt === 'string'
              ? parsed.profile.createdAt
              : new Date().toISOString()
        };
      }

      return {
        completedLessons: Array.isArray(parsed.completedLessons)
          ? parsed.completedLessons.filter((x): x is string => typeof x === 'string')
          : [],
        kycCheckedDocs: Array.isArray(parsed.kycCheckedDocs)
          ? parsed.kycCheckedDocs.filter((x): x is string => typeof x === 'string')
          : [],
        completedVideoLessons: Array.isArray(parsed.completedVideoLessons)
          ? parsed.completedVideoLessons.filter((x): x is string => typeof x === 'string')
          : [],
        completedAlertQuizzes: Array.isArray(parsed.completedAlertQuizzes)
          ? parsed.completedAlertQuizzes.filter((x): x is string => typeof x === 'string')
          : [],
        dismissedAlertIds: Array.isArray(parsed.dismissedAlertIds)
          ? parsed.dismissedAlertIds.filter((x): x is string => typeof x === 'string')
          : [],
        savedVideoIds: Array.isArray(parsed.savedVideoIds)
          ? parsed.savedVideoIds.filter((x): x is string => typeof x === 'string')
          : [],
        quizScores: safeScores,
        activityDates: Array.isArray(parsed.activityDates)
          ? parsed.activityDates.filter((x): x is string => typeof x === 'string')
          : [],
        profile: safeProfile
      };
    }
  } catch {
    // Ignore storage errors
  }
  return EMPTY_STATE;
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ProgressState>(() =>
    typeof window !== 'undefined' ? loadStoredProgress() : EMPTY_STATE
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  const isCompleted = (id: string) => state.completedLessons.includes(id);
  const isVideoCompleted = (id: string) => state.completedVideoLessons.includes(id);
  const isVideoSaved = (id: string) => state.savedVideoIds.includes(id);
  const isAlertQuizCompleted = (id: string) => state.completedAlertQuizzes.includes(id);
  const isAlertDismissed = (id: string) => state.dismissedAlertIds.includes(id);

  const markLessonComplete = (id: string) => {
    setState((prev) =>
      prev.completedLessons.includes(id)
        ? prev
        : {
            ...prev,
            completedLessons: [...prev.completedLessons, id],
            activityDates: addTodayActivity(prev.activityDates)
          }
    );
  };

  const toggleLessonComplete = (id: string) => {
    setState((prev) => {
      const exists = prev.completedLessons.includes(id);
      return {
        ...prev,
        completedLessons: exists
          ? prev.completedLessons.filter((item) => item !== id)
          : [...prev.completedLessons, id],
        activityDates: exists ? prev.activityDates : addTodayActivity(prev.activityDates)
      };
    });
  };

  const markVideoComplete = (id: string) => {
    setState((prev) =>
      prev.completedVideoLessons.includes(id)
        ? prev
        : {
            ...prev,
            completedVideoLessons: [...prev.completedVideoLessons, id],
            activityDates: addTodayActivity(prev.activityDates)
          }
    );
  };

  const toggleVideoComplete = (id: string) => {
    setState((prev) => {
      const exists = prev.completedVideoLessons.includes(id);
      return {
        ...prev,
        completedVideoLessons: exists
          ? prev.completedVideoLessons.filter((item) => item !== id)
          : [...prev.completedVideoLessons, id],
        activityDates: exists ? prev.activityDates : addTodayActivity(prev.activityDates)
      };
    });
  };

  const toggleSaveVideo = (id: string) => {
    setState((prev) => ({
      ...prev,
      savedVideoIds: prev.savedVideoIds.includes(id)
        ? prev.savedVideoIds.filter((item) => item !== id)
        : [...prev.savedVideoIds, id]
    }));
  };

  const recordQuizScore = (quizId: string, score: number, total: number) => {
    if (total <= 0) return;
    setState((prev) => ({
      ...prev,
      quizScores: {
        ...prev.quizScores,
        [quizId]: {
          score: Math.max(0, Math.min(score, total)),
          total,
          updatedAt: new Date().toISOString()
        }
      },
      activityDates: addTodayActivity(prev.activityDates)
    }));
  };

  const markAlertQuizComplete = (id: string) => {
    setState((prev) =>
      prev.completedAlertQuizzes.includes(id)
        ? prev
        : {
            ...prev,
            completedAlertQuizzes: [...prev.completedAlertQuizzes, id],
            activityDates: addTodayActivity(prev.activityDates)
          }
    );
  };

  const dismissAlertBanner = (id: string) => {
    setState((prev) =>
      prev.dismissedAlertIds.includes(id)
        ? prev
        : { ...prev, dismissedAlertIds: [...prev.dismissedAlertIds, id] }
    );
  };

  const toggleKycDoc = (docId: string) => {
    setState((prev) => ({
      ...prev,
      kycCheckedDocs: prev.kycCheckedDocs.includes(docId)
        ? prev.kycCheckedDocs.filter((item) => item !== docId)
        : [...prev.kycCheckedDocs, docId]
    }));
  };

  const saveLearnerProfile = (input: Omit<LearnerProfile, 'createdAt'>) => {
    const cleanName = input.displayName.trim().slice(0, 60);
    if (!cleanName) return;
    setState((prev) => ({
      ...prev,
      profile: {
        displayName: cleanName,
        email: input.email.trim().slice(0, 120),
        alertNotifications: Boolean(input.alertNotifications),
        learningReminders: Boolean(input.learningReminders),
        createdAt: prev.profile?.createdAt ?? new Date().toISOString()
      }
    }));
  };

  const signOutLearnerProfile = () => {
    setState((prev) => ({
      ...prev,
      profile: null
    }));
  };

  const resetProgress = () => {
    setState((prev) => ({
      ...EMPTY_STATE,
      profile: prev.profile
    }));
  };

  const totalTrackable = TRACKABLE_LESSONS.length;
  const completedCount = state.completedLessons.filter((id) =>
    (TRACKABLE_LESSONS as readonly string[]).includes(id)
  ).length;
  const videoCompletedCount = state.completedVideoLessons.length;
  const alertQuizCompletedCount = state.completedAlertQuizzes.length;
  const savedVideoCount = state.savedVideoIds.length;
  const progressPercent = Math.round((completedCount / totalTrackable) * 100);

  const scoreEntries = Object.values(state.quizScores);
  const averageQuizPercent =
    scoreEntries.length > 0
      ? Math.round(
          (scoreEntries.reduce((sum, item) => sum + item.score / item.total, 0) /
            scoreEntries.length) *
            100
        )
      : null;

  const streakDays = computeStreakDays(state.activityDates);
  const weekActivity = computeWeekActivity(state.activityDates);

  const totalCorrectAnswers = scoreEntries.reduce((sum, item) => sum + item.score, 0);
  const xpPoints =
    completedCount * 20 +
    videoCompletedCount * 25 +
    alertQuizCompletedCount * 15 +
    totalCorrectAnswers * 10;
  const xpForNextLevel = 150;
  const level = Math.floor(xpPoints / xpForNextLevel) + 1;
  const xpIntoLevel = xpPoints % xpForNextLevel;

  const cyberItems = [
    state.completedLessons.includes('cyber-quiz'),
    state.completedVideoLessons.includes('fs-suspicious-requests'),
    state.completedVideoLessons.includes('fs-online-scams'),
    state.completedVideoLessons.includes('fs-personal-information'),
    state.completedAlertQuizzes.length > 0
  ];
  const cyberDone = cyberItems.filter(Boolean).length;
  const fraudAwarenessPercent = Math.round((cyberDone / cyberItems.length) * 100);
  const fraudAwarenessLevel: FraudAwarenessLevel =
    fraudAwarenessPercent >= 80
      ? 'Cyber Defender'
      : fraudAwarenessPercent >= 50
        ? 'Vigilant'
        : fraudAwarenessPercent >= 20
          ? 'Aware'
          : 'Starter';

  const makeSkill = (
    id: SkillProgressItem['id'],
    ids: string[],
    videoIds: string[] = []
  ): SkillProgressItem => {
    const total = ids.length + videoIds.length;
    const completed =
      ids.filter((x) => state.completedLessons.includes(x)).length +
      videoIds.filter((x) => state.completedVideoLessons.includes(x)).length;
    return {
      id,
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  };

  const skillsProgress: SkillProgressItem[] = [
    makeSkill(
      'banking',
      ['savings-account', 'account-opening', 'kyc-basics', 'atm-debit', 'banking-quiz'],
      ['fs-bank-account-basics', 'fs-deposit-withdraw', 'fs-atm-safety']
    ),
    makeSkill('digital-payments', ['upi-simulator'], ['fs-upi-payments']),
    makeSkill(
      'budgeting',
      ['family-budget', 'emergency-fund', 'loan-terms'],
      ['fs-monthly-budget', 'fs-how-savings-work']
    ),
    makeSkill(
      'cyber-safety',
      ['cyber-quiz'],
      ['fs-suspicious-requests', 'fs-online-scams', 'fs-personal-information']
    )
  ];

  const value = useMemo<ProgressContextValue>(
    () => ({
      completedLessons: state.completedLessons,
      kycCheckedDocs: state.kycCheckedDocs,
      completedVideoLessons: state.completedVideoLessons,
      completedAlertQuizzes: state.completedAlertQuizzes,
      dismissedAlertIds: state.dismissedAlertIds,
      savedVideoIds: state.savedVideoIds,
      quizScores: state.quizScores,
      activityDates: state.activityDates,
      profile: state.profile,
      totalTrackable,
      completedCount,
      videoCompletedCount,
      alertQuizCompletedCount,
      savedVideoCount,
      progressPercent,
      averageQuizPercent,
      streakDays,
      weekActivity,
      xpPoints,
      level,
      xpIntoLevel,
      xpForNextLevel,
      fraudAwarenessLevel,
      fraudAwarenessPercent,
      skillsProgress,
      isCompleted,
      isVideoCompleted,
      isVideoSaved,
      isAlertQuizCompleted,
      isAlertDismissed,
      toggleLessonComplete,
      markLessonComplete,
      toggleVideoComplete,
      markVideoComplete,
      toggleSaveVideo,
      recordQuizScore,
      markAlertQuizComplete,
      dismissAlertBanner,
      toggleKycDoc,
      saveLearnerProfile,
      signOutLearnerProfile,
      resetProgress
    }),
    [state]
  );

  return (
    <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used within ProgressProvider');
  }
  return ctx;
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { LearningLevel } from '../data/learningPaths';
import { syncUserProgress } from '../services/authService';
import { useAuth } from './AuthContext';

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

export interface QuizHistoryEntry {
  quizId: string;
  score: number;
  total: number;
  timestamp: string;
}

export interface RecentlyViewedVideoEntry {
  id: string;
  viewedAt: string;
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
  startedLessons: string[];
  completedLessons: string[];
  kycCheckedDocs: string[];
  completedVideoLessons: string[];
  recentlyViewedVideos: RecentlyViewedVideoEntry[];
  completedAlertQuizzes: string[];
  dismissedAlertIds: string[];
  savedVideoIds: string[];
  savedLessonIds: string[];
  quizScores: Record<string, QuizScoreRecord>;
  quizHistory: QuizHistoryEntry[];
  activityDates: string[];
  learningLevel: LearningLevel;
  interestTopics: string[];
  profile: LearnerProfile | null;
}

interface ProgressContextValue {
  startedLessons: string[];
  completedLessons: string[];
  kycCheckedDocs: string[];
  completedVideoLessons: string[];
  recentlyViewedVideos: RecentlyViewedVideoEntry[];
  completedAlertQuizzes: string[];
  dismissedAlertIds: string[];
  savedVideoIds: string[];
  savedLessonIds: string[];
  quizScores: Record<string, QuizScoreRecord>;
  quizHistory: QuizHistoryEntry[];
  activityDates: string[];
  learningLevel: LearningLevel;
  interestTopics: string[];
  profile: LearnerProfile | null;
  totalTrackable: number;
  completedCount: number;
  videoCompletedCount: number;
  alertQuizCompletedCount: number;
  savedVideoCount: number;
  savedLessonCount: number;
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
  isLessonSaved: (id: string) => boolean;
  isAlertQuizCompleted: (id: string) => boolean;
  isAlertDismissed: (id: string) => boolean;
  markLessonStarted: (id: string) => void;
  toggleLessonComplete: (id: string) => void;
  markLessonComplete: (id: string) => void;
  toggleVideoComplete: (id: string) => void;
  markVideoComplete: (id: string) => void;
  recordVideoViewed: (id: string) => void;
  toggleSaveVideo: (id: string) => void;
  toggleSaveLesson: (id: string) => void;
  recordQuizScore: (quizId: string, score: number, total: number) => void;
  markAlertQuizComplete: (id: string) => void;
  dismissAlertBanner: (id: string) => void;
  toggleKycDoc: (docId: string) => void;
  setLearningLevel: (level: LearningLevel) => void;
  toggleInterestTopic: (topic: string) => void;
  saveLearnerProfile: (input: Omit<LearnerProfile, 'createdAt'>) => void;
  signOutLearnerProfile: () => void;
  exportProgressSnapshot: () => Record<string, unknown>;
  hydrateProgressSnapshot: (snapshot: Record<string, unknown>) => void;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

const EMPTY_STATE: ProgressState = {
  startedLessons: [],
  completedLessons: [],
  kycCheckedDocs: [],
  completedVideoLessons: [],
  recentlyViewedVideos: [],
  completedAlertQuizzes: [],
  dismissedAlertIds: [],
  savedVideoIds: [],
  savedLessonIds: [],
  quizScores: {},
  quizHistory: [],
  activityDates: [],
  learningLevel: 'beginner',
  interestTopics: ['banking', 'digital-payments', 'cyber-safety'],
  profile: null
};

function todayIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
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

  const fmt = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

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
  const dayOffset = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOffset);

  const out: boolean[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + i);
    out.push(
      set.has(
        `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
      )
    );
  }
  return out;
}

function normalizeStringArray(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
}

function loadStoredProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProgressState>;
      const safeScores: Record<string, QuizScoreRecord> = {};
      if (parsed.quizScores && typeof parsed.quizScores === 'object') {
        for (const [k, v] of Object.entries(parsed.quizScores)) {
          if (v && typeof v === 'object' && typeof v.score === 'number' && typeof v.total === 'number' && v.total > 0) {
            safeScores[k] = {
              score: Math.max(0, Math.min(v.score, v.total)),
              total: v.total,
              updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : new Date().toISOString()
            };
          }
        }
      }

      const safeHistory: QuizHistoryEntry[] = Array.isArray(parsed.quizHistory)
        ? parsed.quizHistory.filter(
            (x): x is QuizHistoryEntry =>
              Boolean(x) &&
              typeof x === 'object' &&
              typeof x.quizId === 'string' &&
              typeof x.score === 'number' &&
              typeof x.total === 'number' &&
              x.total > 0
          )
        : [];

      const safeRecent: RecentlyViewedVideoEntry[] = Array.isArray(parsed.recentlyViewedVideos)
        ? parsed.recentlyViewedVideos.filter(
            (x): x is RecentlyViewedVideoEntry =>
              Boolean(x) && typeof x === 'object' && typeof x.id === 'string' && typeof x.viewedAt === 'string'
          )
        : [];

      let safeProfile: LearnerProfile | null = null;
      if (parsed.profile && typeof parsed.profile === 'object' && typeof parsed.profile.displayName === 'string' && parsed.profile.displayName.trim()) {
        safeProfile = {
          displayName: parsed.profile.displayName.trim().slice(0, 60),
          email: typeof parsed.profile.email === 'string' ? parsed.profile.email.trim().slice(0, 120) : '',
          alertNotifications: Boolean(parsed.profile.alertNotifications),
          learningReminders: Boolean(parsed.profile.learningReminders),
          createdAt: typeof parsed.profile.createdAt === 'string' ? parsed.profile.createdAt : new Date().toISOString()
        };
      }

      const level: LearningLevel =
        parsed.learningLevel === 'intermediate' || parsed.learningLevel === 'advanced'
          ? parsed.learningLevel
          : 'beginner';

      return {
        startedLessons: normalizeStringArray(parsed.startedLessons),
        completedLessons: normalizeStringArray(parsed.completedLessons),
        kycCheckedDocs: normalizeStringArray(parsed.kycCheckedDocs),
        completedVideoLessons: normalizeStringArray(parsed.completedVideoLessons),
        recentlyViewedVideos: safeRecent.slice(0, 20),
        completedAlertQuizzes: normalizeStringArray(parsed.completedAlertQuizzes),
        dismissedAlertIds: normalizeStringArray(parsed.dismissedAlertIds),
        savedVideoIds: normalizeStringArray(parsed.savedVideoIds),
        savedLessonIds: normalizeStringArray(parsed.savedLessonIds),
        quizScores: safeScores,
        quizHistory: safeHistory.slice(-60),
        activityDates: normalizeStringArray(parsed.activityDates),
        learningLevel: level,
        interestTopics:
          Array.isArray(parsed.interestTopics) && parsed.interestTopics.length > 0
            ? normalizeStringArray(parsed.interestTopics)
            : EMPTY_STATE.interestTopics,
        profile: safeProfile
      };
    }
  } catch {
    // Ignore storage errors
  }
  return EMPTY_STATE;
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [state, setState] = useState<ProgressState>(() =>
    typeof window !== 'undefined' ? loadStoredProgress() : EMPTY_STATE
  );
  const syncTimerRef = useRef<number | null>(null);
  const hasHydratedForUserRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  // Keep learning level & interests aligned with authenticated user profile
  useEffect(() => {
    if (user && hasHydratedForUserRef.current !== user.id) {
      hasHydratedForUserRef.current = user.id;
      setState((prev) => ({
        ...prev,
        learningLevel: user.learningLevel || prev.learningLevel,
        interestTopics:
          Array.isArray(user.interestTopics) && user.interestTopics.length > 0
            ? user.interestTopics
            : prev.interestTopics
      }));
    }
    if (!user) {
      hasHydratedForUserRef.current = null;
    }
  }, [user]);

  const exportProgressSnapshot = useCallback((): Record<string, unknown> => ({
    startedLessons: state.startedLessons,
    completedLessons: state.completedLessons,
    kycCheckedDocs: state.kycCheckedDocs,
    completedVideoLessons: state.completedVideoLessons,
    recentlyViewedVideos: state.recentlyViewedVideos,
    completedAlertQuizzes: state.completedAlertQuizzes,
    dismissedAlertIds: state.dismissedAlertIds,
    savedVideoIds: state.savedVideoIds,
    savedLessonIds: state.savedLessonIds,
    quizScores: state.quizScores,
    quizHistory: state.quizHistory,
    activityDates: state.activityDates
  }), [state]);

  // Auto-sync progress snapshot to backend when signed in (debounced)
  useEffect(() => {
    if (!isAuthenticated) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      void syncUserProgress(exportProgressSnapshot());
    }, 1200);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [isAuthenticated, exportProgressSnapshot]);

  const hydrateProgressSnapshot = useCallback((snapshot: Record<string, unknown>) => {
    if (!snapshot || typeof snapshot !== 'object') return;
    setState((prev) => {
      const mergeUnique = (a: string[], b: unknown) =>
        Array.from(new Set([...a, ...normalizeStringArray(b)]));

      const mergedScores = { ...prev.quizScores };
      if (snapshot.quizScores && typeof snapshot.quizScores === 'object') {
        for (const [k, v] of Object.entries(snapshot.quizScores as Record<string, unknown>)) {
          if (v && typeof v === 'object') {
            const rec = v as QuizScoreRecord;
            if (typeof rec.score === 'number' && typeof rec.total === 'number' && rec.total > 0) {
              const existing = mergedScores[k];
              if (!existing || rec.score / rec.total >= existing.score / existing.total) {
                mergedScores[k] = rec;
              }
            }
          }
        }
      }

      const incomingRecent = Array.isArray(snapshot.recentlyViewedVideos)
        ? (snapshot.recentlyViewedVideos as RecentlyViewedVideoEntry[]).filter((x) => x && typeof x.id === 'string')
        : [];
      const recentMap = new Map<string, RecentlyViewedVideoEntry>();
      for (const item of [...incomingRecent, ...prev.recentlyViewedVideos]) {
        if (!recentMap.has(item.id)) recentMap.set(item.id, item);
      }

      const incomingHistory = Array.isArray(snapshot.quizHistory)
        ? (snapshot.quizHistory as QuizHistoryEntry[]).filter((x) => x && typeof x.quizId === 'string')
        : [];

      return {
        ...prev,
        startedLessons: mergeUnique(prev.startedLessons, snapshot.startedLessons),
        completedLessons: mergeUnique(prev.completedLessons, snapshot.completedLessons),
        kycCheckedDocs: mergeUnique(prev.kycCheckedDocs, snapshot.kycCheckedDocs),
        completedVideoLessons: mergeUnique(prev.completedVideoLessons, snapshot.completedVideoLessons),
        recentlyViewedVideos: Array.from(recentMap.values()).slice(0, 20),
        completedAlertQuizzes: mergeUnique(prev.completedAlertQuizzes, snapshot.completedAlertQuizzes),
        dismissedAlertIds: mergeUnique(prev.dismissedAlertIds, snapshot.dismissedAlertIds),
        savedVideoIds: mergeUnique(prev.savedVideoIds, snapshot.savedVideoIds),
        savedLessonIds: mergeUnique(prev.savedLessonIds, snapshot.savedLessonIds),
        quizScores: mergedScores,
        quizHistory: [...prev.quizHistory, ...incomingHistory].slice(-60),
        activityDates: mergeUnique(prev.activityDates, snapshot.activityDates).slice(-60)
      };
    });
  }, []);

  const isCompleted = (id: string) => state.completedLessons.includes(id);
  const isVideoCompleted = (id: string) => state.completedVideoLessons.includes(id);
  const isVideoSaved = (id: string) => state.savedVideoIds.includes(id);
  const isLessonSaved = (id: string) => state.savedLessonIds.includes(id);
  const isAlertQuizCompleted = (id: string) => state.completedAlertQuizzes.includes(id);
  const isAlertDismissed = (id: string) => state.dismissedAlertIds.includes(id);

  const markLessonStarted = (id: string) => {
    setState((prev) =>
      prev.startedLessons.includes(id)
        ? prev
        : { ...prev, startedLessons: [...prev.startedLessons, id] }
    );
  };

  const markLessonComplete = (id: string) => {
    setState((prev) =>
      prev.completedLessons.includes(id)
        ? prev
        : {
            ...prev,
            startedLessons: prev.startedLessons.includes(id)
              ? prev.startedLessons
              : [...prev.startedLessons, id],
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
        startedLessons: prev.startedLessons.includes(id)
          ? prev.startedLessons
          : [...prev.startedLessons, id],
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

  const recordVideoViewed = (id: string) => {
    setState((prev) => {
      const filtered = prev.recentlyViewedVideos.filter((v) => v.id !== id);
      return {
        ...prev,
        recentlyViewedVideos: [{ id, viewedAt: new Date().toISOString() }, ...filtered].slice(0, 15)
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

  const toggleSaveLesson = (id: string) => {
    setState((prev) => ({
      ...prev,
      savedLessonIds: prev.savedLessonIds.includes(id)
        ? prev.savedLessonIds.filter((item) => item !== id)
        : [...prev.savedLessonIds, id]
    }));
  };

  const recordQuizScore = (quizId: string, score: number, total: number) => {
    if (total <= 0) return;
    const boundedScore = Math.max(0, Math.min(score, total));
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      quizScores: {
        ...prev.quizScores,
        [quizId]: {
          score: boundedScore,
          total,
          updatedAt: now
        }
      },
      quizHistory: [
        ...prev.quizHistory,
        { quizId, score: boundedScore, total, timestamp: now }
      ].slice(-60),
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

  const setLearningLevel = (learningLevel: LearningLevel) => {
    setState((prev) => ({ ...prev, learningLevel }));
  };

  const toggleInterestTopic = (topic: string) => {
    setState((prev) => ({
      ...prev,
      interestTopics: prev.interestTopics.includes(topic)
        ? prev.interestTopics.filter((item) => item !== topic)
        : [...prev.interestTopics, topic]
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
    setState((prev) => ({ ...prev, profile: null }));
  };

  const resetProgress = () => {
    setState((prev) => ({
      ...EMPTY_STATE,
      learningLevel: prev.learningLevel,
      interestTopics: prev.interestTopics,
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
  const savedLessonCount = state.savedLessonIds.length;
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
      startedLessons: state.startedLessons,
      completedLessons: state.completedLessons,
      kycCheckedDocs: state.kycCheckedDocs,
      completedVideoLessons: state.completedVideoLessons,
      recentlyViewedVideos: state.recentlyViewedVideos,
      completedAlertQuizzes: state.completedAlertQuizzes,
      dismissedAlertIds: state.dismissedAlertIds,
      savedVideoIds: state.savedVideoIds,
      savedLessonIds: state.savedLessonIds,
      quizScores: state.quizScores,
      quizHistory: state.quizHistory,
      activityDates: state.activityDates,
      learningLevel: state.learningLevel,
      interestTopics: state.interestTopics,
      profile: state.profile,
      totalTrackable,
      completedCount,
      videoCompletedCount,
      alertQuizCompletedCount,
      savedVideoCount,
      savedLessonCount,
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
      isLessonSaved,
      isAlertQuizCompleted,
      isAlertDismissed,
      markLessonStarted,
      toggleLessonComplete,
      markLessonComplete,
      toggleVideoComplete,
      markVideoComplete,
      recordVideoViewed,
      toggleSaveVideo,
      toggleSaveLesson,
      recordQuizScore,
      markAlertQuizComplete,
      dismissAlertBanner,
      toggleKycDoc,
      setLearningLevel,
      toggleInterestTopic,
      saveLearnerProfile,
      signOutLearnerProfile,
      exportProgressSnapshot,
      hydrateProgressSnapshot,
      resetProgress
    }),
    [state, exportProgressSnapshot, hydrateProgressSnapshot]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used within ProgressProvider');
  }
  return ctx;
}

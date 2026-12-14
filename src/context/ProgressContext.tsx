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

interface ProgressState {
  completedLessons: string[];
  kycCheckedDocs: string[];
}

interface ProgressContextValue {
  completedLessons: string[];
  kycCheckedDocs: string[];
  totalTrackable: number;
  completedCount: number;
  progressPercent: number;
  isCompleted: (id: string) => boolean;
  toggleLessonComplete: (id: string) => void;
  markLessonComplete: (id: string) => void;
  toggleKycDoc: (docId: string) => void;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

function loadStoredProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProgressState>;
      return {
        completedLessons: Array.isArray(parsed.completedLessons)
          ? parsed.completedLessons.filter((x): x is string => typeof x === 'string')
          : [],
        kycCheckedDocs: Array.isArray(parsed.kycCheckedDocs)
          ? parsed.kycCheckedDocs.filter((x): x is string => typeof x === 'string')
          : []
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { completedLessons: [], kycCheckedDocs: [] };
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ProgressState>(() =>
    typeof window !== 'undefined'
      ? loadStoredProgress()
      : { completedLessons: [], kycCheckedDocs: [] }
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  const isCompleted = (id: string) => state.completedLessons.includes(id);

  const markLessonComplete = (id: string) => {
    setState((prev) =>
      prev.completedLessons.includes(id)
        ? prev
        : { ...prev, completedLessons: [...prev.completedLessons, id] }
    );
  };

  const toggleLessonComplete = (id: string) => {
    setState((prev) => ({
      ...prev,
      completedLessons: prev.completedLessons.includes(id)
        ? prev.completedLessons.filter((item) => item !== id)
        : [...prev.completedLessons, id]
    }));
  };

  const toggleKycDoc = (docId: string) => {
    setState((prev) => ({
      ...prev,
      kycCheckedDocs: prev.kycCheckedDocs.includes(docId)
        ? prev.kycCheckedDocs.filter((item) => item !== docId)
        : [...prev.kycCheckedDocs, docId]
    }));
  };

  const resetProgress = () => {
    setState({ completedLessons: [], kycCheckedDocs: [] });
  };

  const totalTrackable = TRACKABLE_LESSONS.length;
  const completedCount = state.completedLessons.filter((id) =>
    (TRACKABLE_LESSONS as readonly string[]).includes(id)
  ).length;
  const progressPercent = Math.round((completedCount / totalTrackable) * 100);

  const value = useMemo<ProgressContextValue>(
    () => ({
      completedLessons: state.completedLessons,
      kycCheckedDocs: state.kycCheckedDocs,
      totalTrackable,
      completedCount,
      progressPercent,
      isCompleted,
      toggleLessonComplete,
      markLessonComplete,
      toggleKycDoc,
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

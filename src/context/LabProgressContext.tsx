import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocalizedLabs, getLocalizedProgress } from '@/src/data/mockLabs';
import { ProgressItem } from '@/src/types/lab';

const PROGRESS_STORAGE_KEY = '@prayogkaksh_lab_progress_v1';
const SCHOOL_LICENSE_STORAGE_KEY = '@prayogkaksh_school_license_v1';

export interface LabObservationEntry {
  id: string;
  summary: string;
  timestamp: string;
}

export interface LabProgressRecord {
  labId: string;
  status: 'not-started' | 'in-progress' | 'completed';
  progress: number;
  score?: number;
  quizScore?: number;
  quizTotal?: number;
  observations: LabObservationEntry[];
  checkedApparatus: number[];
  bookmarked: boolean;
  lastAccessed: string;
  completedAt?: string;
}

export interface SchoolLicenseState {
  code: string;
  schoolName: string;
  plan: 'Starter Free' | 'Campus Pro';
  teacherName: string;
  isActivated: boolean;
}

interface LabProgressContextType {
  records: Record<string, LabProgressRecord>;
  schoolLicense: SchoolLicenseState;
  isLoaded: boolean;
  markLabAccessed: (labId: string) => void;
  toggleBookmark: (labId: string) => void;
  toggleApparatus: (labId: string, index: number) => void;
  recordObservation: (labId: string, summary: string) => void;
  recordQuizResult: (labId: string, correct: number, total: number) => void;
  markLabCompleted: (labId: string) => void;
  activateSchoolCode: (code: string, schoolName?: string) => { success: boolean; message: string };
  resetAllProgress: () => Promise<void>;
  getMergedProgressList: (language: 'en' | 'hi') => ProgressItem[];
  getStats: (language: 'en' | 'hi') => {
    completedCount: number;
    inProgressCount: number;
    totalTracked: number;
    totalCatalog: number;
    averageScore: number;
    totalObservations: number;
  };
}

const DEFAULT_LICENSE: SchoolLicenseState = {
  code: '',
  schoolName: '',
  plan: 'Starter Free',
  teacherName: '',
  isActivated: false,
};

function buildInitialRecords(): Record<string, LabProgressRecord> {
  const seed = getLocalizedProgress('en');
  const map: Record<string, LabProgressRecord> = {};
  for (const item of seed) {
    map[item.labId] = {
      labId: item.labId,
      status: item.status,
      progress: item.progress,
      score: item.score,
      observations: [],
      checkedApparatus: [],
      bookmarked: false,
      lastAccessed: item.lastAccessed,
      completedAt: item.status === 'completed' ? '2026-10-24T10:00:00.000Z' : undefined,
    };
  }
  return map;
}

const LabProgressContext = createContext<LabProgressContextType | undefined>(undefined);

export function LabProgressProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState<Record<string, LabProgressRecord>>(buildInitialRecords);
  const [schoolLicense, setSchoolLicense] = useState<SchoolLicenseState>(DEFAULT_LICENSE);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [rawProgress, rawLicense] = await Promise.all([
          AsyncStorage.getItem(PROGRESS_STORAGE_KEY),
          AsyncStorage.getItem(SCHOOL_LICENSE_STORAGE_KEY),
        ]);
        if (rawProgress) {
          const parsed = JSON.parse(rawProgress) as Record<string, LabProgressRecord>;
          if (parsed && typeof parsed === 'object') {
            setRecords((prev) => ({ ...prev, ...parsed }));
          }
        }
        if (rawLicense) {
          const parsedLic = JSON.parse(rawLicense) as SchoolLicenseState;
          if (parsedLic && typeof parsedLic === 'object') {
            setSchoolLicense(parsedLic);
          }
        }
      } catch {
        // Non-fatal fallback to initial state
      } finally {
        setIsLoaded(true);
      }
    }
    load();
  }, []);

  const persistRecords = (updater: (prev: Record<string, LabProgressRecord>) => Record<string, LabProgressRecord>) => {
    setRecords((prev) => {
      const next = updater(prev);
      AsyncStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const formatNow = () => {
    const d = new Date();
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getOrCreate = (prev: Record<string, LabProgressRecord>, labId: string): LabProgressRecord => {
    return (
      prev[labId] || {
        labId,
        status: 'not-started',
        progress: 0,
        observations: [],
        checkedApparatus: [],
        bookmarked: false,
        lastAccessed: formatNow(),
      }
    );
  };

  const markLabAccessed = (labId: string) => {
    if (!labId) return;
    persistRecords((prev) => {
      const cur = getOrCreate(prev, labId);
      if (cur.status === 'completed' && cur.progress >= 100) {
        return {
          ...prev,
          [labId]: { ...cur, lastAccessed: formatNow() },
        };
      }
      return {
        ...prev,
        [labId]: {
          ...cur,
          status: cur.status === 'not-started' ? 'in-progress' : cur.status,
          progress: Math.max(cur.progress, 25),
          lastAccessed: formatNow(),
        },
      };
    });
  };

  const toggleBookmark = (labId: string) => {
    if (!labId) return;
    persistRecords((prev) => {
      const cur = getOrCreate(prev, labId);
      return {
        ...prev,
        [labId]: { ...cur, bookmarked: !cur.bookmarked },
      };
    });
  };

  const toggleApparatus = (labId: string, index: number) => {
    if (!labId) return;
    persistRecords((prev) => {
      const cur = getOrCreate(prev, labId);
      const exists = cur.checkedApparatus.includes(index);
      const nextChecked = exists
        ? cur.checkedApparatus.filter((i) => i !== index)
        : [...cur.checkedApparatus, index];
      return {
        ...prev,
        [labId]: {
          ...cur,
          status: cur.status === 'not-started' ? 'in-progress' : cur.status,
          progress: cur.status === 'completed' ? 100 : Math.max(cur.progress, 40),
          checkedApparatus: nextChecked,
          lastAccessed: formatNow(),
        },
      };
    });
  };

  const recordObservation = (labId: string, summary: string) => {
    if (!labId || !summary.trim()) return;
    persistRecords((prev) => {
      const cur = getOrCreate(prev, labId);
      const entry: LabObservationEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        summary: summary.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const nextObs = [entry, ...cur.observations].slice(0, 15);
      return {
        ...prev,
        [labId]: {
          ...cur,
          status: cur.status === 'completed' ? 'completed' : 'in-progress',
          progress: cur.status === 'completed' ? 100 : Math.max(cur.progress, 65),
          observations: nextObs,
          lastAccessed: formatNow(),
        },
      };
    });
  };

  const recordQuizResult = (labId: string, correct: number, total: number) => {
    if (!labId || total <= 0) return;
    const pct = Math.round((correct / total) * 100);
    persistRecords((prev) => {
      const cur = getOrCreate(prev, labId);
      const hasObs = cur.observations.length > 0;
      const nextStatus = cur.status === 'completed' || hasObs ? 'completed' : 'in-progress';
      const nextProgress = nextStatus === 'completed' ? 100 : Math.max(cur.progress, 85);
      return {
        ...prev,
        [labId]: {
          ...cur,
          status: nextStatus,
          progress: nextProgress,
          score: pct,
          quizScore: correct,
          quizTotal: total,
          lastAccessed: formatNow(),
          completedAt: nextStatus === 'completed' ? cur.completedAt || new Date().toISOString() : undefined,
        },
      };
    });
  };

  const markLabCompleted = (labId: string) => {
    if (!labId) return;
    persistRecords((prev) => {
      const cur = getOrCreate(prev, labId);
      return {
        ...prev,
        [labId]: {
          ...cur,
          status: 'completed',
          progress: 100,
          score: cur.score ?? 90,
          lastAccessed: formatNow(),
          completedAt: cur.completedAt || new Date().toISOString(),
        },
      };
    });
  };

  const activateSchoolCode = (code: string, schoolName?: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean.startsWith('PK-') || clean.length < 6) {
      return {
        success: false,
        message: 'Invalid code format. Use a School, Subscription, or Tool Kit code like PK-CBSE-2026, PK-PRO-2026, or PK-KIT-01.',
      };
    }
    const isKit = clean.startsWith('PK-KIT-');
    const isProSub = clean.startsWith('PK-PRO-');
    const planLabel = isKit ? 'Tool Kit + Pro' : isProSub ? 'Student Pro' : 'Campus Pro';
    const nextLicense: SchoolLicenseState = {
      code: clean,
      schoolName: schoolName?.trim() || (isKit || isProSub ? 'PrayogKaksh Verified Learner' : 'Partner CBSE Science Campus'),
      plan: 'Campus Pro',
      teacherName: 'Verified Science Faculty',
      isActivated: true,
    };
    setSchoolLicense(nextLicense);
    AsyncStorage.setItem(SCHOOL_LICENSE_STORAGE_KEY, JSON.stringify(nextLicense)).catch(() => {});
    return {
      success: true,
      message: `${planLabel} activated (${clean}). Full experiments, tutorials & certificates unlocked.`,
    };
  };

  const resetAllProgress = async () => {
    const fresh = buildInitialRecords();
    setRecords(fresh);
    setSchoolLicense(DEFAULT_LICENSE);
    await Promise.all([
      AsyncStorage.removeItem(PROGRESS_STORAGE_KEY),
      AsyncStorage.removeItem(SCHOOL_LICENSE_STORAGE_KEY),
    ]);
  };

  const getMergedProgressList = (language: 'en' | 'hi'): ProgressItem[] => {
    const catalog = getLocalizedLabs(language);
    const localizedDefaults = getLocalizedProgress(language);
    const defaultById = new Map(localizedDefaults.map((d) => [d.labId, d]));

    const items: ProgressItem[] = [];
    for (const lab of catalog) {
      const rec = records[lab.id];
      if (!rec || rec.status === 'not-started') continue;
      const def = defaultById.get(lab.id);
      items.push({
        labId: lab.id,
        title: lab.title,
        category: lab.category,
        progress: rec.progress,
        lastAccessed: rec.lastAccessed || def?.lastAccessed || formatNow(),
        status: rec.status === 'completed' ? 'completed' : 'in-progress',
        score: rec.score ?? def?.score,
        route: lab.route,
      });
    }
    return items;
  };

  const getStats = (language: 'en' | 'hi') => {
    const catalog = getLocalizedLabs(language);
    const merged = getMergedProgressList(language);
    const completed = merged.filter((m) => m.status === 'completed');
    const inProgress = merged.filter((m) => m.status === 'in-progress');
    const scored = merged.filter((m) => typeof m.score === 'number');
    const avg =
      scored.length > 0
        ? Math.round((scored.reduce((sum, item) => sum + (item.score || 0), 0) / scored.length) * 10) / 10
        : 0;
    const totalObservations = Object.values(records).reduce((sum, r) => sum + r.observations.length, 0);

    return {
      completedCount: completed.length,
      inProgressCount: inProgress.length,
      totalTracked: merged.length,
      totalCatalog: catalog.length,
      averageScore: avg,
      totalObservations,
    };
  };

  return (
    <LabProgressContext.Provider
      value={{
        records,
        schoolLicense,
        isLoaded,
        markLabAccessed,
        toggleBookmark,
        toggleApparatus,
        recordObservation,
        recordQuizResult,
        markLabCompleted,
        activateSchoolCode,
        resetAllProgress,
        getMergedProgressList,
        getStats,
      }}>
      {children}
    </LabProgressContext.Provider>
  );
}

export function useLabProgress() {
  const ctx = useContext(LabProgressContext);
  if (!ctx) {
    throw new Error('useLabProgress must be used within a LabProgressProvider');
  }
  return ctx;
}

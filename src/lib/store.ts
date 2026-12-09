import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { EXERCISES, type SupabaseExerciseRow } from "./sample-data";
import { generateSchedule } from "./schedule";
import {
  fetchSupabaseExercises,
  fetchUserPreferences,
  fetchUserWorkouts,
  getDayFromDateInCurrentWeek,
  isSupabaseConfigured,
  supabase,
  type SupabaseWorkoutRow,
} from "./supabase";
import type {
  ArchivedWeek,
  CompletedMap,
  Day,
  EffortLevel,
  Exercise,
  Preferences,
  ProgressEntry,
  WeeklyPlan,
} from "./types";

const PLAN_STORAGE_KEY = "personal-fitness-planner:plan:v1";
const LOG_STORAGE_KEY = "personal-fitness-planner:completed:v1";
const PROGRESS_ENTRIES_KEY = "personal-fitness-planner:progress-entries:v1";
const ARCHIVED_WEEKS_KEY = "personal-fitness-planner:archived-weeks:v1";

export function createDefaultPlan(catalog: Exercise[] = EXERCISES): WeeklyPlan {
  const preferences: Preferences = {
    goal: "general",
    days: ["Mon", "Wed", "Fri"],
    equipment: ["none", "mat"],
  };
  return {
    preferences,
    schedule: generateSchedule(preferences, catalog),
  };
}

function loadPlan(): WeeklyPlan {
  if (typeof window === "undefined") return createDefaultPlan();
  try {
    const raw = window.localStorage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return createDefaultPlan();
    const parsed = JSON.parse(raw) as WeeklyPlan;
    if (!parsed?.preferences?.goal || !Array.isArray(parsed?.schedule) || parsed.schedule.length !== 7) {
      return createDefaultPlan();
    }
    return parsed;
  } catch {
    return createDefaultPlan();
  }
}

function loadCompleted(): CompletedMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOG_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CompletedMap) : {};
  } catch {
    return {};
  }
}

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function usePlan() {
  const [plan, setPlanState] = useState<WeeklyPlan>(loadPlan);

  useEffect(() => {
    try {
      window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
    } catch {
      // Ignore storage quota errors
    }
  }, [plan]);

  const setPlan = (next: WeeklyPlan) => {
    setPlanState(next);
  };

  return [plan, setPlan] as const;
}

export function useCompletedLog() {
  const [completed, setCompleted] = useState<CompletedMap>(loadCompleted);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(completed));
    } catch {
      // Ignore storage quota errors
    }
  }, [completed]);

  const toggleDayComplete = (day: Day) => {
    setCompleted((prev) => ({ ...prev, [day]: !prev[day] }));
  };

  const mergeCompleted = (updates: CompletedMap) => {
    setCompleted((prev) => ({ ...prev, ...updates }));
  };

  const clearLog = () => setCompleted({});

  return { completed, toggleDayComplete, mergeCompleted, clearLog };
}

export function useProgressStore() {
  const [entries, setEntries] = useState<ProgressEntry[]>(() =>
    loadJson<ProgressEntry[]>(PROGRESS_ENTRIES_KEY, []),
  );
  const [history, setHistory] = useState<ArchivedWeek[]>(() =>
    loadJson<ArchivedWeek[]>(ARCHIVED_WEEKS_KEY, []),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_ENTRIES_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors
    }
  }, [entries]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ARCHIVED_WEEKS_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const addEntry = (input: { date: string; effort: EffortLevel; minutes: number; note: string }) => {
    const entry: ProgressEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...input,
    };
    setEntries((prev) => [entry, ...prev]);
  };

  const deleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const archiveWeek = (week: Omit<ArchivedWeek, "id" | "savedAt">) => {
    const record: ArchivedWeek = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      ...week,
    };
    setHistory((prev) => [record, ...prev].slice(0, 12));
  };

  const deleteArchivedWeek = (id: string) => {
    setHistory((prev) => prev.filter((w) => w.id !== id));
  };

  return {
    entries,
    history,
    addEntry,
    deleteEntry,
    archiveWeek,
    deleteArchivedWeek,
  };
}

export function useExerciseCatalog() {
  const [catalog, setCatalog] = useState<Exercise[]>(EXERCISES);
  const [remoteRows, setRemoteRows] = useState<SupabaseExerciseRow[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    void fetchSupabaseExercises().then(({ catalog: nextCatalog, remoteRows: rows }) => {
      if (!active) return;
      setCatalog(nextCatalog);
      setRemoteRows(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  return { catalog, remoteRows };
}

export function useSupabaseAuthAndHydration({
  catalog,
  entries,
  onHydratePreferences,
  onHydrateCompleted,
}: {
  catalog: Exercise[];
  entries: ProgressEntry[];
  onHydratePreferences: (prefs: Preferences, catalog: Exercise[]) => void;
  onHydrateCompleted: (updates: CompletedMap) => void;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(Boolean(supabase));
  const [remoteWorkouts, setRemoteWorkouts] = useState<SupabaseWorkoutRow[]>([]);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const refreshWorkouts = async (userId: string) => {
    const workouts = await fetchUserWorkouts(userId);
    setRemoteWorkouts(workouts);

    const checkInOnlyDates = new Set(entries.map((e) => e.date));
    const currentWeekCompleted: CompletedMap = {};

    for (const w of workouts) {
      const day = getDayFromDateInCurrentWeek(w.date);
      if (!day) continue;
      const sets = w.sets ?? [];
      const hasExerciseSets = sets.some((s) => Boolean(s.exercise_id));
      // Do not mark a workout day complete if the row only represents a check-in log
      if (hasExerciseSets || !checkInOnlyDates.has(w.date)) {
        currentWeekCompleted[day] = true;
      }
    }

    if (Object.keys(currentWeekCompleted).length > 0) {
      onHydrateCompleted(currentWeekCompleted);
    }
  };

  useEffect(() => {
    if (!user) {
      setRemoteWorkouts([]);
      return;
    }

    let active = true;

    void fetchUserPreferences(user.id).then((prefs) => {
      if (!active || !prefs) return;
      onHydratePreferences(prefs, catalog);
    });

    void refreshWorkouts(user.id);

    return () => {
      active = false;
    };
    // Hydrate only when authenticated user or remote catalog changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, catalog.length]);

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setRemoteWorkouts([]);
  };

  return {
    user,
    authLoading,
    remoteWorkouts,
    refreshWorkouts: () => (user ? refreshWorkouts(user.id) : Promise.resolve()),
    signOut,
  };
}

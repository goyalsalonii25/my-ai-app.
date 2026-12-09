import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mergeSupabaseExercises, type SupabaseExerciseRow } from "./sample-data";
import { DAYS, type Day, type Equipment, type Exercise, type Goal, type PlanItem, type Preferences } from "./types";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

function isConfiguredValue(value: string | undefined, placeholder: string): value is string {
  return Boolean(value && value.trim() && value.trim() !== placeholder);
}

function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const isSupabaseConfigured =
  isConfiguredValue(supabaseUrl, "YOUR_SUPABASE_URL") &&
  isValidHttpUrl(supabaseUrl) &&
  isConfiguredValue(supabaseKey, "YOUR_SUPABASE_PUBLISHABLE_KEY");

const memoryAuthStorage = new Map<string, string>();
const safeAuthStorage = {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryAuthStorage.get(key) ?? null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      memoryAuthStorage.set(key, value);
    }
  },
  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      memoryAuthStorage.delete(key);
    }
  },
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!.trim().replace(/\/rest\/v1\/?$/i, ""), supabaseKey!.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        storage: typeof window !== "undefined" ? safeAuthStorage : undefined,
      },
    })
  : null;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function getDateForDayOfCurrentWeek(day: Day): string {
  const now = new Date();
  const jsDay = now.getDay(); // 0=Sun..6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const targetIndex = DAYS.indexOf(day);
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + mondayOffset + targetIndex);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDayFromDateInCurrentWeek(dateStr: string): Day | null {
  for (const day of DAYS) {
    if (getDateForDayOfCurrentWeek(day) === dateStr) {
      return day;
    }
  }
  return null;
}

export function parseTargetToSetValues(
  target: string,
  fallbackDurationMin: number,
): { reps: number | null; duration_seconds: number | null } {
  const lower = target.toLowerCase();
  const secMatch = lower.match(/(\d+)\s*(?:×|x)?\s*(\d+)?\s*sec/);
  if (secMatch) {
    const first = Number.parseInt(secMatch[1] ?? "0", 10);
    const second = secMatch[2] ? Number.parseInt(secMatch[2], 10) : null;
    const seconds = second ? first * second : first;
    return { reps: null, duration_seconds: seconds > 0 ? seconds : fallbackDurationMin * 60 };
  }

  const minMatch = lower.match(/(\d+)\s*(?:×|x)?\s*(\d+)?\s*min/);
  if (minMatch) {
    const first = Number.parseInt(minMatch[1] ?? "0", 10);
    const second = minMatch[2] ? Number.parseInt(minMatch[2], 10) : null;
    const mins = second ? first * second : first;
    return { reps: null, duration_seconds: mins > 0 ? mins * 60 : fallbackDurationMin * 60 };
  }

  const repMatch = lower.match(/(\d+)\s*(?:×|x)\s*(\d+)/);
  if (repMatch) {
    const sets = Number.parseInt(repMatch[1] ?? "1", 10);
    const perSet = Number.parseInt(repMatch[2] ?? "10", 10);
    return { reps: Math.max(1, sets * perSet), duration_seconds: null };
  }

  const singleNum = lower.match(/(\d+)/);
  if (singleNum) {
    return { reps: Number.parseInt(singleNum[1] ?? "10", 10), duration_seconds: null };
  }

  return { reps: null, duration_seconds: fallbackDurationMin * 60 };
}

export async function fetchSupabaseExercises(): Promise<{
  catalog: Exercise[];
  remoteRows: SupabaseExerciseRow[];
}> {
  if (!supabase) return { catalog: mergeSupabaseExercises([]), remoteRows: [] };

  const { data, error } = await supabase
    .from("exercises")
    .select("id, name, equipment, instructions")
    .order("name");

  if (error || !data) {
    return { catalog: mergeSupabaseExercises([]), remoteRows: [] };
  }

  const rows = data as SupabaseExerciseRow[];
  return {
    catalog: mergeSupabaseExercises(rows),
    remoteRows: rows,
  };
}

export interface SupabasePreferencesRow {
  user_id: string;
  goal: string | null;
  days: string[] | null;
  equipment: string[] | null;
}

const VALID_GOALS = new Set<Goal>(["strength", "endurance", "mobility", "general"]);
const VALID_DAYS = new Set<Day>(DAYS);
const VALID_EQUIPMENT = new Set<Equipment>(["none", "dumbbells", "bands", "mat", "kettlebell"]);

export function mapPreferencesRow(row: SupabasePreferencesRow): Preferences | null {
  if (!row.goal || !VALID_GOALS.has(row.goal as Goal)) return null;
  const days = (row.days ?? []).filter((d): d is Day => VALID_DAYS.has(d as Day));
  const equipment = (row.equipment ?? []).filter((e): e is Equipment =>
    VALID_EQUIPMENT.has(e as Equipment),
  );
  if (days.length === 0 || equipment.length === 0) return null;
  return {
    goal: row.goal as Goal,
    days,
    equipment,
  };
}

export async function fetchUserPreferences(userId: string): Promise<Preferences | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("preferences")
    .select("user_id, goal, days, equipment")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return mapPreferencesRow(data as SupabasePreferencesRow);
}

export async function saveUserPreferences(userId: string, prefs: Preferences): Promise<void> {
  if (!supabase) return;

  const { data: existing, error: fetchError } = await supabase
    .from("preferences")
    .select("user_id")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  if (fetchError) throw fetchError;

  if (existing) {
    const { error } = await supabase
      .from("preferences")
      .update({
        goal: prefs.goal,
        days: prefs.days,
        equipment: prefs.equipment,
      })
      .eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("preferences").insert({
      user_id: userId,
      goal: prefs.goal,
      days: prefs.days,
      equipment: prefs.equipment,
    });
    if (error) throw error;
  }
}

export interface SupabaseSetRow {
  workout_id: string | null;
  exercise_id: string | null;
  reps: number | null;
  duration_seconds: number | null;
}

export interface SupabaseWorkoutRow {
  id: string;
  user_id: string | null;
  date: string;
  sets?: SupabaseSetRow[];
}

export async function fetchUserWorkouts(userId: string): Promise<SupabaseWorkoutRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("workouts")
    .select("id, user_id, date, sets(workout_id, exercise_id, reps, duration_seconds)")
    .eq("user_id", userId)
    .order("date", { ascending: false });

  if (error || !data) return [];
  return data as SupabaseWorkoutRow[];
}

export async function ensureWorkoutForDate(userId: string, date: string): Promise<string | null> {
  if (!supabase) return null;

  const { data: existing, error: selectError } = await supabase
    .from("workouts")
    .select("id, date")
    .eq("user_id", userId)
    .eq("date", date)
    .limit(1)
    .maybeSingle();

  if (selectError) throw selectError;
  if (existing?.id) return existing.id as string;

  const { data: inserted, error: insertError } = await supabase
    .from("workouts")
    .insert({ user_id: userId, date })
    .select("id")
    .single();

  if (insertError) throw insertError;
  return inserted.id as string;
}

function resolveRemoteExerciseId(
  itemExerciseId: string,
  catalog: Exercise[],
  remoteRows: SupabaseExerciseRow[],
): string | null {
  if (isUuid(itemExerciseId) && remoteRows.some((r) => r.id === itemExerciseId)) {
    return itemExerciseId;
  }
  const localEx = catalog.find((e) => e.id === itemExerciseId);
  if (!localEx) return null;
  const matchByName = remoteRows.find(
    (r) => r.name.trim().toLowerCase() === localEx.name.trim().toLowerCase(),
  );
  return matchByName?.id ?? null;
}

export async function recordCompletedWorkoutDay(
  userId: string,
  date: string,
  items: PlanItem[],
  catalog: Exercise[],
  remoteRows: SupabaseExerciseRow[],
): Promise<void> {
  if (!supabase) return;
  const workoutId = await ensureWorkoutForDate(userId, date);
  if (!workoutId) return;

  const { data: existingSets, error: setsError } = await supabase
    .from("sets")
    .select("workout_id, exercise_id, reps, duration_seconds")
    .eq("workout_id", workoutId);

  if (setsError) throw setsError;

  const existingExerciseIds = new Set(
    ((existingSets ?? []) as SupabaseSetRow[])
      .map((s) => s.exercise_id)
      .filter((id): id is string => Boolean(id)),
  );

  const setsToInsert: Array<{
    workout_id: string;
    exercise_id: string;
    reps: number | null;
    duration_seconds: number | null;
  }> = [];

  for (const item of items) {
    const remoteExerciseId = resolveRemoteExerciseId(item.exerciseId, catalog, remoteRows);
    if (!remoteExerciseId || existingExerciseIds.has(remoteExerciseId)) continue;

    existingExerciseIds.add(remoteExerciseId);
    const ex = catalog.find((e) => e.id === item.exerciseId);
    const parsed = parseTargetToSetValues(item.target, ex?.durationMin ?? 4);
    setsToInsert.push({
      workout_id: workoutId,
      exercise_id: remoteExerciseId,
      reps: parsed.reps,
      duration_seconds: parsed.duration_seconds,
    });
  }

  if (setsToInsert.length > 0) {
    const { error: insertSetsError } = await supabase.from("sets").insert(setsToInsert);
    if (insertSetsError) throw insertSetsError;
  }
}

export async function removeCompletedWorkoutDay(
  userId: string,
  date: string,
  items: PlanItem[],
  catalog: Exercise[],
  remoteRows: SupabaseExerciseRow[],
  hasCheckInOnDate: boolean,
): Promise<void> {
  if (!supabase) return;

  const { data: existingWorkout, error: findError } = await supabase
    .from("workouts")
    .select("id")
    .eq("user_id", userId)
    .eq("date", date)
    .limit(1)
    .maybeSingle();

  if (findError || !existingWorkout?.id) return;
  const workoutId = existingWorkout.id as string;

  const exerciseIdsForDay = items
    .map((item) => resolveRemoteExerciseId(item.exerciseId, catalog, remoteRows))
    .filter((id): id is string => Boolean(id));

  // Only delete exercise sets belonging to this planned workout; never delete check-in sets (exercise_id IS NULL)
  if (exerciseIdsForDay.length > 0) {
    const { error: delSetsError } = await supabase
      .from("sets")
      .delete()
      .eq("workout_id", workoutId)
      .in("exercise_id", exerciseIdsForDay);
    if (delSetsError) throw delSetsError;
  }

  // Check if any sets (such as check-ins) remain before deciding whether to delete the workout row
  const { data: remainingSets, error: remError } = await supabase
    .from("sets")
    .select("workout_id, exercise_id")
    .eq("workout_id", workoutId);

  if (remError) throw remError;

  if ((!remainingSets || remainingSets.length === 0) && !hasCheckInOnDate) {
    const { error: delWorkoutError } = await supabase
      .from("workouts")
      .delete()
      .eq("id", workoutId)
      .eq("user_id", userId);
    if (delWorkoutError) throw delWorkoutError;
  }
}

export async function recordCheckInToSupabase(
  userId: string,
  date: string,
  minutes: number,
): Promise<void> {
  if (!supabase) return;
  const workoutId = await ensureWorkoutForDate(userId, date);
  if (!workoutId) return;

  const durationSeconds = Math.max(60, Math.round(minutes * 60));

  // Avoid creating identical duplicate check-in sets on the same workout & duration
  const { data: existingCheckInSets, error: checkError } = await supabase
    .from("sets")
    .select("workout_id, exercise_id, duration_seconds")
    .eq("workout_id", workoutId)
    .is("exercise_id", null)
    .eq("duration_seconds", durationSeconds)
    .limit(1);

  if (checkError) throw checkError;
  if (existingCheckInSets && existingCheckInSets.length > 0) return;

  const { error: insertError } = await supabase.from("sets").insert({
    workout_id: workoutId,
    exercise_id: null,
    reps: null,
    duration_seconds: durationSeconds,
  });

  if (insertError) throw insertError;
}

export async function deleteCheckInFromSupabase(
  userId: string,
  date: string,
  minutes: number,
  keepDayWorkoutIfCompleted: boolean,
): Promise<void> {
  if (!supabase) return;

  const { data: existingWorkout, error: findError } = await supabase
    .from("workouts")
    .select("id")
    .eq("user_id", userId)
    .eq("date", date)
    .limit(1)
    .maybeSingle();

  if (findError || !existingWorkout?.id) return;
  const workoutId = existingWorkout.id as string;

  const { error: delSetError } = await supabase
    .from("sets")
    .delete()
    .eq("workout_id", workoutId)
    .is("exercise_id", null)
    .eq("duration_seconds", Math.max(60, Math.round(minutes * 60)));

  if (delSetError) throw delSetError;

  const { data: remainingSets, error: remError } = await supabase
    .from("sets")
    .select("workout_id")
    .eq("workout_id", workoutId);

  if (remError) throw remError;

  if ((!remainingSets || remainingSets.length === 0) && !keepDayWorkoutIfCompleted) {
    await supabase
      .from("workouts")
      .delete()
      .eq("id", workoutId)
      .eq("user_id", userId);
  }
}

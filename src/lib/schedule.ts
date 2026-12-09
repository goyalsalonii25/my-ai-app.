import { DAYS, type Equipment, type Exercise, type Goal, type PlanDay, type Preferences } from "./types";

export function filterByEquipment(exercises: Exercise[], equipment: Equipment[]): Exercise[] {
  const allowed = new Set<Equipment>(["none", ...equipment]);
  return exercises.filter((ex) => allowed.has(ex.equipment));
}

const SESSION_FOCUS_ROTATION: Record<Goal, string[]> = {
  strength: ["Full-body foundation", "Upper body & core", "Lower body & balance"],
  endurance: ["Steady cardio & legs", "Low-impact stamina", "Active core & pace"],
  mobility: ["Spine & hip mobility", "Full-body flow", "Posture & gentle core"],
  general: ["Balanced full body", "Light cardio & core", "Strength & stretch"],
};

function scoreExerciseForFocus(ex: Exercise, goal: Goal, focus: string, equipment: Equipment[]): number {
  let score = 0;
  if (ex.goalTags.includes(goal)) score += 3;
  if (equipment.includes(ex.equipment) && ex.equipment !== "none") score += 2;

  const f = focus.toLowerCase();
  if (f.includes("upper") && ex.focusArea === "Upper") score += 4;
  if (f.includes("lower") && ex.focusArea === "Lower") score += 4;
  if (f.includes("core") && ex.focusArea === "Core") score += 3;
  if ((f.includes("cardio") || f.includes("stamina") || f.includes("pace")) && ex.focusArea === "Cardio") score += 4;
  if ((f.includes("mobility") || f.includes("flow") || f.includes("stretch") || f.includes("posture")) && ex.focusArea === "Mobility") {
    score += 4;
  }
  return score;
}

export function generateSchedule(preferences: Preferences, exercises: Exercise[]): PlanDay[] {
  const available = filterByEquipment(exercises, preferences.equipment);
  const selectedDays = new Set(preferences.days);
  const focusList = SESSION_FOCUS_ROTATION[preferences.goal];

  let workoutIndex = 0;

  return DAYS.map((day) => {
    if (!selectedDays.has(day)) {
      return {
        day,
        rest: true,
        focus: "Rest & recovery",
        items: [],
      };
    }

    const focus = focusList[workoutIndex % focusList.length] ?? "Balanced full body";
    const offset = workoutIndex * 2;
    workoutIndex += 1;

    const ranked = [...available].sort((a, b) => {
      const diff =
        scoreExerciseForFocus(b, preferences.goal, focus, preferences.equipment) -
        scoreExerciseForFocus(a, preferences.goal, focus, preferences.equipment);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    });

    // Pick 3–4 complementary exercises with subtle rotation across days
    const pool = ranked.slice(0, Math.min(ranked.length, 8));
    const picked: Exercise[] = [];
    for (let i = 0; i < pool.length && picked.length < 4; i++) {
      const candidate = pool[(i + offset) % pool.length];
      if (candidate && !picked.some((p) => p.id === candidate.id)) {
        picked.push(candidate);
      }
    }

    // Ensure at least 3 exercises if pool has them
    for (const candidate of ranked) {
      if (picked.length >= 3) break;
      if (!picked.some((p) => p.id === candidate.id)) {
        picked.push(candidate);
      }
    }

    return {
      day,
      rest: false,
      focus,
      items: picked.map((ex) => ({
        exerciseId: ex.id,
        target: ex.defaultTarget,
      })),
    };
  });
}

import type { Equipment, Exercise } from "./types";

export const EXERCISES: Exercise[] = [
  {
    id: "bodyweight-squat",
    name: "Bodyweight Squat",
    equipment: "none",
    focusArea: "Lower",
    goalTags: ["strength", "general"],
    defaultTarget: "2 × 10 reps",
    durationMin: 4,
    cue: "Sit hips back as if lowering to a chair, keeping heels flat and chest tall.",
  },
  {
    id: "incline-pushup",
    name: "Incline Push-Up",
    equipment: "none",
    focusArea: "Upper",
    goalTags: ["strength", "general"],
    defaultTarget: "2 × 8 reps",
    durationMin: 4,
    cue: "Place hands on a sturdy counter or bench, brace your core, and lower slowly.",
  },
  {
    id: "glute-bridge",
    name: "Glute Bridge",
    equipment: "mat",
    focusArea: "Lower",
    goalTags: ["strength", "mobility", "general"],
    defaultTarget: "2 × 12 reps",
    durationMin: 4,
    cue: "Press through your heels to lift hips until shoulders, hips, and knees align.",
  },
  {
    id: "bird-dog",
    name: "Bird Dog",
    equipment: "mat",
    focusArea: "Core",
    goalTags: ["mobility", "strength", "general"],
    defaultTarget: "2 × 8 each side",
    durationMin: 5,
    cue: "Extend opposite arm and leg slowly without letting your lower back sag.",
  },
  {
    id: "brisk-march",
    name: "Brisk March or Step Touch",
    equipment: "none",
    focusArea: "Cardio",
    goalTags: ["endurance", "general"],
    defaultTarget: "3 × 3 min",
    durationMin: 10,
    cue: "Swing arms naturally and keep a conversational breathing pace.",
  },
  {
    id: "step-jacks",
    name: "Low-Impact Step Jacks",
    equipment: "none",
    focusArea: "Cardio",
    goalTags: ["endurance", "general"],
    defaultTarget: "3 × 40 sec",
    durationMin: 5,
    cue: "Step one foot out at a time while raising arms overhead in a smooth rhythm.",
  },
  {
    id: "cat-cow",
    name: "Cat-Cow Spine Flow",
    equipment: "mat",
    focusArea: "Mobility",
    goalTags: ["mobility", "general"],
    defaultTarget: "2 × 8 breaths",
    durationMin: 4,
    cue: "Inhale to gently arch your chest forward, exhale to round your upper back.",
  },
  {
    id: "dead-bug",
    name: "Dead Bug",
    equipment: "mat",
    focusArea: "Core",
    goalTags: ["strength", "mobility"],
    defaultTarget: "2 × 8 each side",
    durationMin: 5,
    cue: "Keep your lower back gently pressed toward the mat as you lower heel and arm.",
  },
  {
    id: "calf-raises",
    name: "Standing Calf Raises",
    equipment: "none",
    focusArea: "Lower",
    goalTags: ["strength", "endurance", "general"],
    defaultTarget: "2 × 15 reps",
    durationMin: 3,
    cue: "Rise onto the balls of your feet with a light fingertip touch on a wall for balance.",
  },
  {
    id: "thoracic-openers",
    name: "Open-Book Thoracic Twist",
    equipment: "mat",
    focusArea: "Mobility",
    goalTags: ["mobility"],
    defaultTarget: "2 × 6 each side",
    durationMin: 5,
    cue: "Lie on your side with knees stacked and rotate your top shoulder open slowly.",
  },
  {
    id: "shoulder-circles",
    name: "Arm & Shoulder Circles",
    equipment: "none",
    focusArea: "Mobility",
    goalTags: ["mobility", "general"],
    defaultTarget: "2 × 30 sec",
    durationMin: 3,
    cue: "Trace slow, wide circles while keeping your neck relaxed.",
  },
  {
    id: "reverse-lunge",
    name: "Supported Reverse Lunge",
    equipment: "none",
    focusArea: "Lower",
    goalTags: ["strength", "endurance"],
    defaultTarget: "2 × 8 each leg",
    durationMin: 5,
    cue: "Step back smoothly, lower only as far as feels comfortable, and drive through the front heel.",
  },
  {
    id: "dumbbell-goblet-squat",
    name: "Dumbbell Goblet Squat",
    equipment: "dumbbells",
    focusArea: "Lower",
    goalTags: ["strength", "general"],
    defaultTarget: "3 × 10 reps",
    durationMin: 5,
    cue: "Hold one light dumbbell vertically at chest height and keep elbows tucked.",
  },
  {
    id: "dumbbell-row",
    name: "Supported Dumbbell Row",
    equipment: "dumbbells",
    focusArea: "Upper",
    goalTags: ["strength", "general"],
    defaultTarget: "3 × 10 each side",
    durationMin: 6,
    cue: "Brace one hand on a chair, pull the dumbbell toward your hip, and pause briefly.",
  },
  {
    id: "dumbbell-overhead-press",
    name: "Seated Dumbbell Press",
    equipment: "dumbbells",
    focusArea: "Upper",
    goalTags: ["strength"],
    defaultTarget: "2 × 10 reps",
    durationMin: 5,
    cue: "Press dumbbells overhead without shrugging shoulders toward your ears.",
  },
  {
    id: "dumbbell-rdl",
    name: "Dumbbell Romanian Deadlift",
    equipment: "dumbbells",
    focusArea: "Lower",
    goalTags: ["strength", "mobility"],
    defaultTarget: "2 × 10 reps",
    durationMin: 5,
    cue: "Soften your knees, hinge hips straight back, and feel a gentle stretch in hamstrings.",
  },
  {
    id: "band-pull-apart",
    name: "Band Pull-Apart",
    equipment: "bands",
    focusArea: "Upper",
    goalTags: ["strength", "mobility", "general"],
    defaultTarget: "2 × 12 reps",
    durationMin: 4,
    cue: "Hold the band at shoulder height and draw shoulder blades together smoothly.",
  },
  {
    id: "band-seated-row",
    name: "Seated Band Row",
    equipment: "bands",
    focusArea: "Upper",
    goalTags: ["strength", "general"],
    defaultTarget: "3 × 12 reps",
    durationMin: 5,
    cue: "Loop band around your feet, sit tall, and pull elbows straight back past your ribs.",
  },
  {
    id: "band-lateral-walk",
    name: "Mini-Band Lateral Walk",
    equipment: "bands",
    focusArea: "Lower",
    goalTags: ["strength", "endurance"],
    defaultTarget: "2 × 10 steps each way",
    durationMin: 4,
    cue: "Keep slight tension in the band and avoid letting knees cave inward.",
  },
  {
    id: "kettlebell-deadlift",
    name: "Kettlebell Sumo Deadlift",
    equipment: "kettlebell",
    focusArea: "Lower",
    goalTags: ["strength", "general"],
    defaultTarget: "3 × 10 reps",
    durationMin: 5,
    cue: "Stand with feet slightly wider than hips, hinge down, and stand tall using glutes.",
  },
  {
    id: "kettlebell-halo",
    name: "Kettlebell Halo",
    equipment: "kettlebell",
    focusArea: "Mobility",
    goalTags: ["mobility", "strength"],
    defaultTarget: "2 × 6 each direction",
    durationMin: 4,
    cue: "Circle the kettlebell slowly around your head while keeping ribs stacked over hips.",
  },
  {
    id: "kettlebell-carry",
    name: "Suitcase March Carry",
    equipment: "kettlebell",
    focusArea: "Core",
    goalTags: ["strength", "endurance", "general"],
    defaultTarget: "2 × 30 sec each side",
    durationMin: 5,
    cue: "Hold kettlebell in one hand and march in place without leaning to the side.",
  },
  {
    id: "worlds-greatest-stretch",
    name: "Gentle Lunge & Reach",
    equipment: "none",
    focusArea: "Mobility",
    goalTags: ["mobility", "general"],
    defaultTarget: "2 × 5 each side",
    durationMin: 5,
    cue: "Step into an easy lunge and reach one arm overhead to open hips and chest.",
  },
  {
    id: "box-step-ups",
    name: "Low Step-Ups",
    equipment: "none",
    focusArea: "Cardio",
    goalTags: ["endurance", "strength", "general"],
    defaultTarget: "3 × 45 sec",
    durationMin: 5,
    cue: "Step onto a low bottom stair or sturdy step, alternating lead legs smoothly.",
  },
];

const EXERCISE_MAP = new Map(EXERCISES.map((ex) => [ex.id, ex]));
const EXERCISE_BY_NAME = new Map(EXERCISES.map((ex) => [ex.name.toLowerCase(), ex]));

export function normalizeEquipment(raw: string | null | undefined): Equipment {
  const val = (raw ?? "").trim().toLowerCase();
  if (!val || val === "none" || val.includes("bodyweight") || val.includes("no equipment")) {
    return "none";
  }
  if (val.includes("dumbbell")) return "dumbbells";
  if (val.includes("band")) return "bands";
  if (val.includes("mat") || val.includes("yoga")) return "mat";
  if (val.includes("kettlebell")) return "kettlebell";
  return "none";
}

function inferFocusArea(name: string): Exercise["focusArea"] {
  const lower = name.toLowerCase();
  if (lower.includes("squat") || lower.includes("lunge") || lower.includes("bridge") || lower.includes("deadlift") || lower.includes("calf")) {
    return "Lower";
  }
  if (lower.includes("push") || lower.includes("row") || lower.includes("press") || lower.includes("pull")) {
    return "Upper";
  }
  if (lower.includes("plank") || lower.includes("bird") || lower.includes("bug") || lower.includes("core") || lower.includes("carry")) {
    return "Core";
  }
  if (lower.includes("march") || lower.includes("jack") || lower.includes("walk") || lower.includes("step") || lower.includes("cardio")) {
    return "Cardio";
  }
  if (lower.includes("stretch") || lower.includes("cat") || lower.includes("twist") || lower.includes("circle") || lower.includes("halo") || lower.includes("mobility")) {
    return "Mobility";
  }
  return "Full Body";
}

export interface SupabaseExerciseRow {
  id: string;
  name: string;
  equipment: string | null;
  instructions: string | null;
}

export function mergeSupabaseExercises(rows: SupabaseExerciseRow[]): Exercise[] {
  if (!rows.length) return EXERCISES;

  const remoteExercises: Exercise[] = rows.map((row) => {
    const localMatch = EXERCISE_BY_NAME.get(row.name.trim().toLowerCase());
    return {
      id: row.id,
      name: row.name,
      equipment: row.equipment ? normalizeEquipment(row.equipment) : localMatch?.equipment ?? "none",
      focusArea: localMatch?.focusArea ?? inferFocusArea(row.name),
      goalTags: localMatch?.goalTags ?? ["general", "strength", "endurance", "mobility"],
      defaultTarget: localMatch?.defaultTarget ?? "2 × 10 reps",
      durationMin: localMatch?.durationMin ?? 4,
      cue: row.instructions?.trim() || localMatch?.cue || "Move smoothly with steady breathing and controlled form.",
    };
  });

  // Include local exercises whose names aren't already in Supabase so custom/default plans remain rich
  const remoteNames = new Set(remoteExercises.map((e) => e.name.trim().toLowerCase()));
  const extraLocal = EXERCISES.filter((e) => !remoteNames.has(e.name.trim().toLowerCase()));
  return [...remoteExercises, ...extraLocal];
}

export function exerciseById(id: string, catalog: Exercise[] = EXERCISES): Exercise | undefined {
  return catalog.find((ex) => ex.id === id) ?? EXERCISE_MAP.get(id);
}

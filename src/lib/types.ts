export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type Day = (typeof DAYS)[number];

export type Goal = "strength" | "endurance" | "mobility" | "general";

export const GOAL_LABEL: Record<Goal, string> = {
  strength: "Build gentle strength",
  endurance: "Improve stamina & cardio",
  mobility: "Move better & stretch",
  general: "Stay active & feel good",
};

export type Equipment = "none" | "dumbbells" | "bands" | "mat" | "kettlebell";

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  none: "No equipment",
  dumbbells: "Dumbbells",
  bands: "Resistance bands",
  mat: "Yoga mat",
  kettlebell: "Kettlebell",
};

export interface Exercise {
  id: string;
  name: string;
  equipment: Equipment;
  focusArea: "Upper" | "Lower" | "Core" | "Cardio" | "Mobility" | "Full Body";
  goalTags: Goal[];
  defaultTarget: string;
  durationMin: number;
  cue: string;
}

export interface PlanItem {
  exerciseId: string;
  target: string;
}

export interface PlanDay {
  day: Day;
  rest: boolean;
  focus: string;
  items: PlanItem[];
}

export interface Preferences {
  goal: Goal;
  days: Day[];
  equipment: Equipment[];
}

export interface WeeklyPlan {
  preferences: Preferences;
  schedule: PlanDay[];
}

export type CompletedMap = Record<string, boolean>;

export type EffortLevel = "light" | "steady" | "strong";

export const EFFORT_LABEL: Record<EffortLevel, string> = {
  light: "Light",
  steady: "Steady",
  strong: "Strong",
};

export interface ProgressEntry {
  id: string;
  date: string;
  effort: EffortLevel;
  minutes: number;
  note: string;
}

export interface ArchivedWeek {
  id: string;
  weekLabel: string;
  goal: Goal;
  completedWorkouts: number;
  plannedWorkouts: number;
  completedMinutes: number;
  savedAt: string;
}

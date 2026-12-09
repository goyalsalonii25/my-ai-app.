import { useState } from "react";
import { Check, Moon, Pencil, Plus, Sparkles, Trash2, Wand2 } from "lucide-react";
import { PageHeader } from "./AppShell";
import { useToast } from "./Toast";
import { Badge, Button, Input, Label, SelectField } from "./ui";
import { EXERCISES, exerciseById } from "../lib/sample-data";
import { filterByEquipment, generateSchedule } from "../lib/schedule";
import {
  DAYS,
  EQUIPMENT_LABEL,
  GOAL_LABEL,
  type CompletedMap,
  type Day,
  type Equipment,
  type Exercise,
  type Goal,
  type PlanDay,
  type Preferences,
  type WeeklyPlan,
} from "../lib/types";
import { cn } from "../lib/utils";

const chip = (on: boolean) =>
  cn(
    "rounded-full border px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
    on
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border bg-card text-foreground hover:border-primary/50",
  );

interface MyPlanViewProps {
  plan: WeeklyPlan;
  onChangePlan: (next: WeeklyPlan) => void;
  completed: CompletedMap;
  onToggleComplete: (day: Day) => void;
  catalog?: Exercise[];
  onSavePreferences?: (prefs: Preferences) => void;
}

export function MyPlanView({
  plan,
  onChangePlan,
  completed,
  onToggleComplete,
  catalog = EXERCISES,
  onSavePreferences,
}: MyPlanViewProps) {
  const toast = useToast();
  const [goal, setGoal] = useState<Goal | "">(plan.preferences.goal);
  const [days, setDays] = useState<Day[]>(plan.preferences.days);
  const [equipment, setEquipment] = useState<Equipment[]>(plan.preferences.equipment);
  const [errors, setErrors] = useState<string[]>([]);
  const [editing, setEditing] = useState<Day | null>(null);

  const toggleDay = (d: Day) =>
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  const toggleEq = (e: Equipment) =>
    setEquipment((prev) =>
      e === "none"
        ? ["none"]
        : prev.includes(e)
          ? prev.filter((x) => x !== e)
          : [...prev.filter((x) => x !== "none"), e],
    );

  const validate = () => {
    const errs: string[] = [];
    if (!goal) errs.push("Choose a fitness goal.");
    if (days.length === 0) errs.push("Pick at least one workout day.");
    if (days.length > 6) errs.push("Keep at least one rest day — choose 6 days or fewer.");
    if (equipment.length === 0) errs.push("Select your equipment (or 'No equipment').");
    setErrors(errs);
    return errs.length === 0 && goal ? goal : null;
  };

  const generate = () => {
    const validGoal = validate();
    if (!validGoal) return;
    const preferences = {
      goal: validGoal,
      days: DAYS.filter((d) => days.includes(d)),
      equipment,
    };
    onChangePlan({
      preferences,
      schedule: generateSchedule(preferences, catalog),
    });
    onSavePreferences?.(preferences);
    setEditing(null);
    toast.success("Weekly plan generated");
  };

  const updateDay = (updated: PlanDay) => {
    onChangePlan({
      ...plan,
      schedule: plan.schedule.map((d) => (d.day === updated.day ? updated : d)),
    });
  };

  const workoutCount = plan.schedule.filter((d) => !d.rest).length;
  const completedCount = plan.schedule.filter((d) => !d.rest && completed[d.day]).length;

  const goalOptions = (Object.keys(GOAL_LABEL) as Goal[]).map((g) => ({
    value: g,
    label: GOAL_LABEL[g],
  }));

  return (
    <>
      <PageHeader
        eyebrow="My Plan"
        title="Your week, made simple"
        subtitle="Tell us your goal, the days you can train and what equipment you have. We'll build a gentle, beginner-friendly week you can edit any time."
      >
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300 tabular-nums">
          <span className="font-medium text-white">{GOAL_LABEL[plan.preferences.goal]}</span>
          <span aria-hidden="true">·</span>
          <span>{workoutCount} workouts</span>
          <span aria-hidden="true">·</span>
          <span>{7 - workoutCount} rest days</span>
          <span aria-hidden="true">·</span>
          <span>
            {completedCount}/{workoutCount} completed
          </span>
        </div>
      </PageHeader>

      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
          <h2 className="font-display text-xl font-semibold text-foreground">Preferences</h2>
          <div className="mt-5 space-y-6">
            <div className="space-y-2">
              <Label>Fitness goal *</Label>
              <SelectField
                ariaLabel="Fitness goal"
                value={goal}
                onValueChange={(v) => setGoal(v as Goal)}
                placeholder="Select a goal"
                options={goalOptions}
              />
            </div>

            <div className="space-y-2">
              <Label>Available workout days *</Label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => (
                  <button
                    type="button"
                    key={d}
                    aria-pressed={days.includes(d)}
                    onClick={() => toggleDay(d)}
                    className={chip(days.includes(d))}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Available equipment *</Label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(EQUIPMENT_LABEL) as Equipment[]).map((e) => (
                  <button
                    type="button"
                    key={e}
                    aria-pressed={equipment.includes(e)}
                    onClick={() => toggleEq(e)}
                    className={chip(equipment.includes(e))}
                  >
                    {EQUIPMENT_LABEL[e]}
                  </button>
                ))}
              </div>
            </div>

            {errors.length > 0 && (
              <ul
                role="alert"
                className="space-y-1 rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 text-sm text-destructive"
              >
                {errors.map((e) => (
                  <li key={e}>• {e}</li>
                ))}
              </ul>
            )}

            <Button size="lg" onClick={generate} className="w-full sm:w-auto">
              <Wand2 />
              Generate weekly plan
            </Button>
          </div>
        </section>

        <AiPanel goal={goal} days={days} equipment={equipment} />
      </div>

      <section className="mt-10">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-foreground">Weekly schedule</h2>
          <p className="text-sm text-muted-foreground tabular-nums">
            {workoutCount} active days · {7 - workoutCount} rest days
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plan.schedule.map((d) => (
            <DayCard
              key={d.day}
              day={d}
              equipment={plan.preferences.equipment}
              catalog={catalog}
              editing={editing === d.day}
              completed={Boolean(completed[d.day])}
              onToggleComplete={() => onToggleComplete(d.day)}
              onEdit={() => setEditing(editing === d.day ? null : d.day)}
              onChange={updateDay}
            />
          ))}
        </div>
      </section>
    </>
  );
}

function DayCard({
  day,
  equipment,
  catalog,
  editing,
  completed,
  onToggleComplete,
  onEdit,
  onChange,
}: {
  day: PlanDay;
  equipment: Equipment[];
  catalog: Exercise[];
  editing: boolean;
  completed: boolean;
  onToggleComplete: () => void;
  onEdit: () => void;
  onChange: (d: PlanDay) => void;
}) {
  const options = filterByEquipment(catalog, equipment);

  return (
    <article
      className={cn(
        "flex flex-col rounded-2xl border border-border p-4 shadow-soft transition-colors duration-150",
        day.rest ? "bg-muted/70" : "bg-card",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-lg font-semibold text-foreground">{day.day}</span>
        <div className="flex items-center gap-1">
          {!day.rest && !editing && (
            <Button
              variant={completed ? "default" : "ghost"}
              size="icon"
              aria-label={completed ? `Mark ${day.day} incomplete` : `Mark ${day.day} complete`}
              aria-pressed={completed}
              onClick={onToggleComplete}
              className="size-8 rounded-lg"
            >
              <Check className="size-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${editing ? "Done editing" : "Edit"} ${day.day}`}
            onClick={onEdit}
            className="size-8 rounded-lg"
          >
            {editing ? <Check className="size-4" /> : <Pencil className="size-4" />}
          </Button>
        </div>
      </div>

      {editing ? (
        <div className="mt-3 space-y-3">
          <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={day.rest}
              onChange={(e) =>
                onChange({
                  ...day,
                  rest: e.target.checked,
                  focus: e.target.checked ? "Rest & recovery" : "Workout",
                  items: e.target.checked ? [] : day.items,
                })
              }
              className="size-4 accent-primary rounded"
            />
            Rest day
          </label>

          {!day.rest && (
            <>
              <Input
                aria-label="Session focus"
                value={day.focus}
                placeholder="Session focus"
                onChange={(e) => onChange({ ...day, focus: e.target.value })}
              />
              <div className="divide-y divide-border">
                {day.items.map((it, i) => (
                  <div key={i} className="space-y-1.5 py-2.5 first:pt-1 last:pb-1">
                    <select
                      aria-label="Exercise"
                      value={it.exerciseId}
                      onChange={(e) =>
                        onChange({
                          ...day,
                          items: day.items.map((x, j) =>
                            j === i ? { ...x, exerciseId: e.target.value } : x,
                          ),
                        })
                      }
                      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm text-foreground focus-visible:border-primary focus-visible:outline-none"
                    >
                      {options.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1.5">
                      <Input
                        aria-label="Target"
                        value={it.target}
                        onChange={(e) =>
                          onChange({
                            ...day,
                            items: day.items.map((x, j) =>
                              j === i ? { ...x, target: e.target.value } : x,
                            ),
                          })
                        }
                        className="h-8 text-sm tabular-nums"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remove exercise"
                        onClick={() =>
                          onChange({
                            ...day,
                            items: day.items.filter((_, j) => j !== i),
                          })
                        }
                        className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              {day.items.length < 6 && options[0] && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    onChange({
                      ...day,
                      items: [
                        ...day.items,
                        { exerciseId: options[0]!.id, target: options[0]!.defaultTarget },
                      ],
                    })
                  }
                >
                  <Plus />
                  Add exercise
                </Button>
              )}
            </>
          )}
        </div>
      ) : day.rest ? (
        <div className="mt-3 flex flex-1 flex-col items-start gap-2 text-muted-foreground">
          <Moon className="size-5" />
          <p className="text-sm leading-relaxed">
            Rest & recovery. A light walk or stretch is plenty.
          </p>
        </div>
      ) : (
        <div className="mt-1.5 flex flex-1 flex-col">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-primary truncate">{day.focus}</span>
            {completed && (
              <span className="font-medium text-foreground shrink-0">Done</span>
            )}
          </div>
          <ul className="mt-3 divide-y divide-border/70">
            {day.items.map((it, i) => (
              <li key={i} className="py-2 first:pt-0 last:pb-0 text-sm">
                <p className="font-medium text-foreground">
                  {exerciseById(it.exerciseId, catalog)?.name ?? "Exercise"}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                  {it.target}
                </p>
              </li>
            ))}
            {day.items.length === 0 && (
              <li className="py-2 text-sm text-muted-foreground">
                No exercises yet — tap edit to add.
              </li>
            )}
          </ul>
        </div>
      )}
    </article>
  );
}

interface AiSuggestionResult {
  source: "gemini";
  text: string;
}

function AiPanel({
  goal,
  days,
  equipment,
}: {
  goal: Goal | "";
  days: Day[];
  equipment: Equipment[];
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiSuggestionResult | null>(null);

  const ready = Boolean(goal && days.length > 0 && equipment.length > 0);

  const requestSuggestion = async () => {
    if (!ready || !goal) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/suggest-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal,
          days: DAYS.filter((d) => days.includes(d)),
          equipment,
        }),
      });
      const data = (await response.json()) as Partial<AiSuggestionResult> & { error?: string };
      if (!response.ok || !data.text) {
        throw new Error(data.error || "Couldn't get a suggestion. Please try again.");
      }
      setResult({ source: "gemini", text: data.text });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't get a suggestion. Please try again.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="flex flex-col rounded-3xl border border-border bg-secondary p-6 shadow-soft">
      <div className="flex items-center gap-2">
        <Sparkles className="size-5 text-primary" />
        <h2 className="font-display text-xl font-semibold text-foreground">
          AI schedule suggestion
        </h2>
      </div>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Get coaching tips tailored to your current preferences.
      </p>

      <Button
        className="mt-4 w-full sm:w-auto"
        disabled={!ready || pending}
        onClick={requestSuggestion}
      >
        <Sparkles />
        {pending ? "Thinking…" : "Suggest a schedule"}
      </Button>

      {!ready && (
        <p className="mt-2.5 text-xs text-muted-foreground">
          Pick a goal, days and equipment first.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {pending && !result && (
        <div className="mt-4 space-y-2.5 rounded-2xl border border-border bg-card p-4">
          <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
          <div className="h-3 w-full animate-pulse rounded bg-muted" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
          <div className="h-3 w-4/6 animate-pulse rounded bg-muted" />
        </div>
      )}

      {result && !pending && (
        <div className="mt-4 rounded-2xl border border-border bg-card p-4">
          <Badge variant="default">Gemini suggestion</Badge>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground">
            {result.text}
          </p>
        </div>
      )}
    </section>
  );
}

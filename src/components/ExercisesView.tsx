import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "./AppShell";
import { useToast } from "./Toast";
import { Button, Input } from "./ui";
import { EXERCISES } from "../lib/sample-data";
import { EQUIPMENT_LABEL, type Day, type Equipment, type Exercise, type WeeklyPlan } from "../lib/types";
import { cn } from "../lib/utils";

interface ExercisesViewProps {
  plan: WeeklyPlan;
  onChangePlan: (next: WeeklyPlan) => void;
  catalog?: Exercise[];
}

export function ExercisesView({
  plan,
  onChangePlan,
  catalog = EXERCISES,
}: ExercisesViewProps) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [eqFilter, setEqFilter] = useState<Equipment | "all">("all");
  const workoutDays = plan.schedule.filter((d) => !d.rest).map((d) => d.day);
  const [targetDay, setTargetDay] = useState<Day>(workoutDays[0] ?? "Mon");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((ex) => {
      if (eqFilter !== "all" && ex.equipment !== eqFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.focusArea.toLowerCase().includes(q) ||
        ex.cue.toLowerCase().includes(q)
      );
    });
  }, [catalog, query, eqFilter]);

  const addExerciseToDay = (ex: Exercise) => {
    const selectedDay = plan.schedule.find((d) => d.day === targetDay);
    if (!selectedDay) return;
    if (!selectedDay.rest && selectedDay.items.length >= 6) {
      toast.error(`${targetDay} already has 6 exercises`);
      return;
    }

    const updatedSchedule = plan.schedule.map((d) => {
      if (d.day !== targetDay) return d;
      return {
        ...d,
        rest: false,
        focus: d.rest ? `${ex.focusArea} focus` : d.focus,
        items: [...d.items, { exerciseId: ex.id, target: ex.defaultTarget }],
      };
    });

    onChangePlan({ ...plan, schedule: updatedSchedule });
    toast.success(`Added ${ex.name} to ${targetDay}`);
  };

  return (
    <>
      <PageHeader
        eyebrow="Exercises"
        title="Beginner exercise library"
        subtitle="Browse gentle movements by equipment and add any exercise straight into a day on your weekly schedule."
      >
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300 tabular-nums">
          <span className="font-medium text-white">{catalog.length} movements</span>
          <span aria-hidden="true">·</span>
          <span>5 equipment options</span>
          <span aria-hidden="true">·</span>
          <span>Clear form cues</span>
        </div>
      </PageHeader>

      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-soft lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Search exercises"
            placeholder="Search movements or cues..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEqFilter("all")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
              eqFilter === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            All
          </button>
          {(Object.keys(EQUIPMENT_LABEL) as Equipment[]).map((eq) => (
            <button
              key={eq}
              type="button"
              onClick={() => setEqFilter(eq)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                eqFilter === eq
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              {EQUIPMENT_LABEL[eq]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-sm shrink-0">
          <label htmlFor="add-to-day" className="text-muted-foreground whitespace-nowrap">
            Add to:
          </label>
          <select
            id="add-to-day"
            value={targetDay}
            onChange={(e) => setTargetDay(e.target.value as Day)}
            className="h-9 rounded-lg border border-border bg-card px-2.5 text-sm font-medium text-foreground focus-visible:border-primary focus-visible:outline-none"
          >
            {plan.schedule.map((d) => (
              <option key={d.day} value={d.day}>
                {d.day} {d.rest ? "(Rest)" : `(${d.items.length})`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center shadow-soft">
          <p className="font-medium text-foreground">No exercises match your search.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Clear your search text or switch equipment filters to see all movements.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setQuery("");
              setEqFilter("all");
            }}
          >
            Show all exercises
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ex) => (
            <article
              key={ex.id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-soft"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                  <span className="font-medium text-primary">{ex.focusArea}</span>
                  <span aria-hidden="true">·</span>
                  <span>{EQUIPMENT_LABEL[ex.equipment]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ex.durationMin} min</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-foreground">
                  {ex.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{ex.cue}</p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="text-xs font-medium text-foreground tabular-nums">
                  {ex.defaultTarget}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addExerciseToDay(ex)}
                >
                  <Plus />
                  Add to {targetDay}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

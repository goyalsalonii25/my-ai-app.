import { Check, Moon, RotateCcw } from "lucide-react";
import { PageHeader } from "./AppShell";
import { Button } from "./ui";
import { EXERCISES, exerciseById } from "../lib/sample-data";
import { GOAL_LABEL, type CompletedMap, type Day, type Exercise, type WeeklyPlan } from "../lib/types";
import { cn } from "../lib/utils";

interface WeeklyLogViewProps {
  plan: WeeklyPlan;
  completed: CompletedMap;
  onToggleComplete: (day: Day) => void;
  onClearLog: () => void;
  onBackToPlan: () => void;
  catalog?: Exercise[];
}

export function WeeklyLogView({
  plan,
  completed,
  onToggleComplete,
  onClearLog,
  onBackToPlan,
  catalog = EXERCISES,
}: WeeklyLogViewProps) {
  const workoutDays = plan.schedule.filter((d) => !d.rest);
  const completedCount = workoutDays.filter((d) => completed[d.day]).length;
  const totalMinutes = plan.schedule.reduce((sum, day) => {
    if (day.rest) return sum;
    return (
      sum +
      day.items.reduce(
        (daySum, item) => daySum + (exerciseById(item.exerciseId, catalog)?.durationMin ?? 4),
        0,
      )
    );
  }, 0);

  return (
    <>
      <PageHeader
        eyebrow="Weekly Log"
        title="Steady progress, one session at a time"
        subtitle="Check off each workout as you finish it. Consistency beats intensity every week."
      >
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300 tabular-nums">
          <span className="font-medium text-white">{GOAL_LABEL[plan.preferences.goal]}</span>
          <span aria-hidden="true">·</span>
          <span>
            {completedCount} of {workoutDays.length} workouts done
          </span>
          <span aria-hidden="true">·</span>
          <span>{totalMinutes} planned minutes</span>
        </div>
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <p className="text-xs font-medium text-muted-foreground">Completed this week</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground tabular-nums">
            {completedCount} / {workoutDays.length}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <p className="text-xs font-medium text-muted-foreground">Planned movement time</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground tabular-nums">
            {totalMinutes} min
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <p className="text-xs font-medium text-muted-foreground">Recovery days</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground tabular-nums">
            {7 - workoutDays.length} days
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-card shadow-soft overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-foreground">7-day checklist</h2>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClearLog}>
              <RotateCcw />
              Clear checkmarks
            </Button>
            <Button variant="outline" size="sm" onClick={onBackToPlan}>
              Edit schedule
            </Button>
          </div>
        </div>

        <div className="divide-y divide-border">
          {plan.schedule.map((day) => {
            const isDone = Boolean(completed[day.day]);
            const dayMinutes = day.items.reduce(
              (acc, it) => acc + (exerciseById(it.exerciseId, catalog)?.durationMin ?? 4),
              0,
            );

            return (
              <div
                key={day.day}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors",
                  day.rest ? "bg-muted/40" : "hover:bg-muted/20",
                )}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-12 font-display text-base font-semibold text-foreground shrink-0">
                    {day.day}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{day.focus}</p>
                    <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                      {day.rest
                        ? "Rest & recovery"
                        : `${day.items.length} exercises · ~${dayMinutes} min`}
                    </p>
                  </div>
                </div>

                {day.rest ? (
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Moon className="size-4" />
                    <span>Rest day</span>
                  </div>
                ) : (
                  <Button
                    variant={isDone ? "default" : "outline"}
                    size="sm"
                    aria-pressed={isDone}
                    onClick={() => onToggleComplete(day.day)}
                  >
                    <Check />
                    {isDone ? "Completed" : "Mark complete"}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

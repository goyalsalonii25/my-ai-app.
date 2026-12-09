import { useMemo, useState, type FormEvent } from "react";
import { Archive, Check, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "./AppShell";
import { useToast } from "./Toast";
import { Button, Input, Label } from "./ui";
import { EXERCISES, exerciseById } from "../lib/sample-data";
import { getDayFromDateInCurrentWeek, type SupabaseWorkoutRow } from "../lib/supabase";
import {
  EFFORT_LABEL,
  GOAL_LABEL,
  type ArchivedWeek,
  type CompletedMap,
  type Day,
  type EffortLevel,
  type Exercise,
  type ProgressEntry,
  type WeeklyPlan,
} from "../lib/types";
import { cn } from "../lib/utils";

interface MyProgressViewProps {
  plan: WeeklyPlan;
  completed: CompletedMap;
  onToggleComplete: (day: Day) => void;
  onClearWeekCheckmarks: () => void;
  entries: ProgressEntry[];
  history: ArchivedWeek[];
  onAddEntry: (input: { date: string; effort: EffortLevel; minutes: number; note: string }) => void;
  onDeleteEntry: (id: string) => void;
  onArchiveWeek: (week: Omit<ArchivedWeek, "id" | "savedAt">) => void;
  onDeleteArchivedWeek: (id: string) => void;
  catalog?: Exercise[];
  remoteWorkouts?: SupabaseWorkoutRow[];
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDefaultWeekLabel(): string {
  const now = new Date();
  return `Week of ${now.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

export function MyProgressView({
  plan,
  completed,
  onToggleComplete,
  onClearWeekCheckmarks,
  entries,
  history,
  onAddEntry,
  onDeleteEntry,
  onArchiveWeek,
  onDeleteArchivedWeek,
  catalog = EXERCISES,
  remoteWorkouts = [],
}: MyProgressViewProps) {
  const toast = useToast();

  const [date, setDate] = useState(getTodayIso);
  const [effort, setEffort] = useState<EffortLevel>("steady");
  const [minutesText, setMinutesText] = useState("20");
  const [note, setNote] = useState("");
  const [weekLabel, setWeekLabel] = useState(getDefaultWeekLabel);

  const dayStats = useMemo(() => {
    return plan.schedule.map((day) => {
      const plannedMinutes = day.rest
        ? 0
        : day.items.reduce(
            (sum, item) => sum + (exerciseById(item.exerciseId, catalog)?.durationMin ?? 4),
            0,
          );
      const isDone = !day.rest && Boolean(completed[day.day]);
      return {
        day: day.day,
        rest: day.rest,
        focus: day.focus,
        plannedMinutes,
        completedMinutes: isDone ? plannedMinutes : 0,
        isDone,
      };
    });
  }, [plan.schedule, completed, catalog]);

  const plannedWorkouts = dayStats.filter((d) => !d.rest).length;
  const completedWorkouts = dayStats.filter((d) => d.isDone).length;
  const completionPct =
    plannedWorkouts > 0 ? Math.round((completedWorkouts / plannedWorkouts) * 100) : 0;

  const plannedMinutes = dayStats.reduce((sum, d) => sum + d.plannedMinutes, 0);
  const completedMinutes = dayStats.reduce((sum, d) => sum + d.completedMinutes, 0);
  const maxDayMinutes = Math.max(20, ...dayStats.map((d) => d.plannedMinutes));

  const focusBreakdown = useMemo(() => {
    const map = new Map<string, { planned: number; done: number }>();
    for (const day of plan.schedule) {
      if (day.rest) continue;
      const isDone = Boolean(completed[day.day]);
      for (const item of day.items) {
        const ex = exerciseById(item.exerciseId, catalog);
        const area = ex?.focusArea ?? "Full Body";
        const mins = ex?.durationMin ?? 4;
        const curr = map.get(area) ?? { planned: 0, done: 0 };
        curr.planned += mins;
        if (isDone) curr.done += mins;
        map.set(area, curr);
      }
    }
    return Array.from(map.entries())
      .map(([area, val]) => ({ area, ...val }))
      .sort((a, b) => b.planned - a.planned);
  }, [plan.schedule, completed, catalog]);

  const previousRemoteWorkouts = useMemo(
    () => remoteWorkouts.filter((w) => !getDayFromDateInCurrentWeek(w.date)),
    [remoteWorkouts],
  );
  const previousRemoteMinutes = useMemo(() => {
    return previousRemoteWorkouts.reduce((sum, w) => {
      const secs = (w.sets ?? []).reduce((s, set) => s + (set.duration_seconds ?? 0), 0);
      return sum + (secs > 0 ? Math.round(secs / 60) : 20);
    }, 0);
  }, [previousRemoteWorkouts]);

  const totalWorkoutsAllTime =
    completedWorkouts +
    Math.max(
      previousRemoteWorkouts.length,
      history.reduce((sum, w) => sum + w.completedWorkouts, 0),
    );
  const totalMinutesAllTime =
    completedMinutes +
    Math.max(
      previousRemoteMinutes,
      history.reduce((sum, w) => sum + w.completedMinutes, 0),
    );
  const checkInMinutes = entries.reduce((sum, e) => sum + e.minutes, 0);

  const handleSaveEntry = (e: FormEvent) => {
    e.preventDefault();
    const parsedMinutes = Number.parseInt(minutesText, 10);
    if (!date) {
      toast.error("Choose a date for your check-in");
      return;
    }
    if (Number.isNaN(parsedMinutes) || parsedMinutes < 1 || parsedMinutes > 240) {
      toast.error("Enter workout minutes between 1 and 240");
      return;
    }
    const cleanNote = note.trim() || `${EFFORT_LABEL[effort]} session logged`;
    onAddEntry({
      date,
      effort,
      minutes: parsedMinutes,
      note: cleanNote,
    });
    setNote("");
    toast.success("Progress check-in saved");
  };

  const handleArchiveWeek = (resetAfter: boolean) => {
    const cleanLabel = weekLabel.trim() || getDefaultWeekLabel();
    onArchiveWeek({
      weekLabel: cleanLabel,
      goal: plan.preferences.goal,
      completedWorkouts,
      plannedWorkouts,
      completedMinutes,
    });
    if (resetAfter) {
      onClearWeekCheckmarks();
      toast.success(`Saved "${cleanLabel}" and started a fresh week`);
    } else {
      toast.success(`Saved "${cleanLabel}" to history`);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="My Progress"
        title="Your consistency, in view"
        subtitle="See how your week adds up, save completed weeks to your history, and jot down quick notes on how each session felt."
      >
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300 tabular-nums">
          <span className="font-medium text-white">{GOAL_LABEL[plan.preferences.goal]}</span>
          <span aria-hidden="true">·</span>
          <span>{completionPct}% week completion</span>
          <span aria-hidden="true">·</span>
          <span>{completedMinutes} min completed</span>
          <span aria-hidden="true">·</span>
          <span>{history.length} saved weeks</span>
        </div>
      </PageHeader>

      <section aria-label="Progress summary" className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <p className="text-xs font-medium text-muted-foreground">This week</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground tabular-nums">
            {completedWorkouts} / {plannedWorkouts}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {completionPct}% of planned sessions
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <p className="text-xs font-medium text-muted-foreground">Active minutes this week</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground tabular-nums">
            {completedMinutes} min
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            of {plannedMinutes} min scheduled
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <p className="text-xs font-medium text-muted-foreground">Total sessions logged</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground tabular-nums">
            {totalWorkoutsAllTime}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {totalMinutesAllTime} min across current & saved weeks
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
          <p className="text-xs font-medium text-muted-foreground">Personal check-ins</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground tabular-nums">
            {entries.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {checkInMinutes} min in session notes
          </p>
        </div>
      </section>

      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="flex flex-col justify-between rounded-3xl border border-border bg-card p-6 shadow-soft">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-foreground">
                  Weekly movement breakdown
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Click any workout day below to toggle completion.
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-slate-200" aria-hidden="true" />
                  Planned
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-primary" aria-hidden="true" />
                  Completed
                </span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-7 gap-2 sm:gap-3">
              {dayStats.map((d) => {
                const plannedHeight = d.rest
                  ? 8
                  : Math.max(18, Math.round((d.plannedMinutes / maxDayMinutes) * 100));
                const doneHeight = d.isDone ? plannedHeight : 0;

                return (
                  <button
                    key={d.day}
                    type="button"
                    disabled={d.rest}
                    onClick={() => !d.rest && onToggleComplete(d.day)}
                    aria-label={
                      d.rest
                        ? `${d.day}: Rest day`
                        : `${d.day}: ${d.plannedMinutes} min planned, ${d.isDone ? "completed" : "not completed"}`
                    }
                    className={cn(
                      "group flex flex-col items-center rounded-xl p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                      d.rest ? "cursor-default opacity-60" : "hover:bg-muted/60",
                    )}
                  >
                    <span className="mb-2 text-xs font-medium text-muted-foreground tabular-nums">
                      {d.rest ? "Rest" : `${d.plannedMinutes}m`}
                    </span>
                    <div className="relative flex h-32 w-full max-w-[38px] items-end justify-center overflow-hidden rounded-lg bg-muted/60 p-1">
                      <div
                        className={cn(
                          "w-full rounded-md transition-all duration-150",
                          d.rest ? "bg-slate-200/70" : "bg-slate-200",
                        )}
                        style={{ height: `${plannedHeight}%` }}
                      />
                      {!d.rest && doneHeight > 0 && (
                        <div
                          className="absolute right-1 bottom-1 left-1 rounded-md bg-primary transition-all duration-150"
                          style={{ height: `${doneHeight}%` }}
                        />
                      )}
                    </div>
                    <span className="mt-2 text-xs font-semibold text-foreground">{d.day}</span>
                    <span className="mt-0.5 text-[11px] text-muted-foreground">
                      {d.rest ? "—" : d.isDone ? "Done" : "Open"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 border-t border-border pt-5">
            <h3 className="text-sm font-semibold text-foreground">Focus area balance</h3>
            {focusBreakdown.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                Add exercises to a workout day to see your movement balance.
              </p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {focusBreakdown.map((item) => {
                  const pct =
                    item.planned > 0 ? Math.round((item.done / item.planned) * 100) : 0;
                  return (
                    <div key={item.area} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-foreground">{item.area}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {item.done} / {item.planned} min
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-150"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="flex flex-col rounded-3xl border border-border bg-secondary p-6 shadow-soft">
          <h2 className="font-display text-xl font-semibold text-foreground">Log a check-in</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Record how a session felt or note a small milestone.
          </p>

          <form onSubmit={handleSaveEntry} className="mt-5 flex flex-1 flex-col space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="progress-date">Date</Label>
                <Input
                  id="progress-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="progress-minutes">Minutes</Label>
                <Input
                  id="progress-minutes"
                  type="number"
                  min={1}
                  max={240}
                  value={minutesText}
                  onChange={(e) => setMinutesText(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>How did it feel?</Label>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-card p-1">
                {(Object.keys(EFFORT_LABEL) as EffortLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={effort === lvl}
                    onClick={() => setEffort(lvl)}
                    className={cn(
                      "rounded-lg py-2 text-xs font-medium whitespace-nowrap transition-colors",
                      effort === lvl
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {EFFORT_LABEL[lvl]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="progress-note">Note (optional)</Label>
              <Input
                id="progress-note"
                placeholder="e.g. Squats felt steadier, 15 min walk"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={140}
              />
            </div>

            <Button type="submit" className="mt-auto w-full">
              <Plus />
              Save check-in
            </Button>
          </form>
        </section>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card shadow-soft overflow-hidden">
          <div className="border-b border-border px-6 py-4">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Saved weekly snapshots
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Archive your current week whenever you finish it to track multi-week consistency.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Input
                aria-label="Week label"
                value={weekLabel}
                onChange={(e) => setWeekLabel(e.target.value)}
                className="h-9 flex-1 min-w-[160px]"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleArchiveWeek(false)}
              >
                <Archive />
                Save week
              </Button>
              <Button
                size="sm"
                onClick={() => handleArchiveWeek(true)}
              >
                <Check />
                Save & start fresh
              </Button>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-foreground">No saved weeks yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Save your current week above to keep a record as you move week to week.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {history.map((item) => {
                const pct =
                  item.plannedWorkouts > 0
                    ? Math.round((item.completedWorkouts / item.plannedWorkouts) * 100)
                    : 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-6 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {item.weekLabel}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {GOAL_LABEL[item.goal]} · {item.completedWorkouts}/{item.plannedWorkouts}{" "}
                        workouts ({pct}%) · {item.completedMinutes} min
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${item.weekLabel}`}
                      onClick={() => onDeleteArchivedWeek(item.id)}
                      className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card shadow-soft overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-border px-6 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-foreground">
                Check-in history
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Recent workout notes saved in your browser.
              </p>
            </div>
            <span className="text-xs font-medium text-muted-foreground tabular-nums">
              {entries.length} entries
            </span>
          </div>

          {entries.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-foreground">No check-ins logged yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Use the check-in form above to record how your sessions feel.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-4 px-6 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                      <span className="font-medium text-foreground">{entry.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-primary">
                        {EFFORT_LABEL[entry.effort]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.minutes} min</span>
                    </div>
                    <p className="mt-1 text-sm text-foreground">{entry.note}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete check-in"
                    onClick={() => onDeleteEntry(entry.id)}
                    className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

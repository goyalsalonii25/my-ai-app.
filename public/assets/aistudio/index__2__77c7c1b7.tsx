import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Moon, Pencil, Plus, Sparkles, Trash2, Wand2, Check } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EXERCISES, exerciseById } from "@/lib/sample-data";
import { filterByEquipment, generateSchedule } from "@/lib/schedule";
import { usePlan } from "@/lib/store";
import { suggestSchedule } from "@/lib/ai.functions";
import { DAYS, EQUIPMENT_LABEL, GOAL_LABEL, type Day, type Equipment, type Goal, type PlanDay } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "My Plan — Personal Fitness Planner" },
      { name: "description", content: "Create a modest, editable weekly workout schedule from your goal, days and equipment." },
      { property: "og:title", content: "My Plan — Personal Fitness Planner" },
      { property: "og:description", content: "Create a modest, editable weekly workout schedule." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MyPlan,
});

const chip = (on: boolean) =>
  cn("rounded-full border px-4 py-2 text-sm font-medium transition", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50");

function MyPlan() {
  const [plan, setPlan] = usePlan();
  const [goal, setGoal] = useState<Goal | "">(plan.preferences.goal);
  const [days, setDays] = useState<Day[]>(plan.preferences.days);
  const [equipment, setEquipment] = useState<Equipment[]>(plan.preferences.equipment);
  const [errors, setErrors] = useState<string[]>([]);
  const [editing, setEditing] = useState<Day | null>(null);

  const toggleDay = (d: Day) => setDays((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));
  const toggleEq = (e: Equipment) =>
    setEquipment((p) => (e === "none" ? ["none"] : p.includes(e) ? p.filter((x) => x !== e) : [...p.filter((x) => x !== "none"), e]));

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
    const g = validate();
    if (!g) return;
    const preferences = { goal: g, days: DAYS.filter((d) => days.includes(d)), equipment };
    setPlan({ preferences, schedule: generateSchedule(preferences, EXERCISES) });
    setEditing(null);
    toast.success("Weekly plan generated");
  };

  const updateDay = (day: PlanDay) => setPlan({ ...plan, schedule: plan.schedule.map((d) => (d.day === day.day ? day : d)) });
  const workoutCount = plan.schedule.filter((d) => !d.rest).length;

  return (
    <>
      <PageHeader eyebrow="My Plan" title="Your week, made simple" subtitle="Tell us your goal, the days you can train and what equipment you have. We'll build a gentle, beginner-friendly week you can edit any time.">
        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          <span className="rounded-full bg-hero-foreground/10 px-3 py-1">{GOAL_LABEL[plan.preferences.goal]}</span>
          <span className="rounded-full bg-hero-foreground/10 px-3 py-1">{workoutCount} workouts · {7 - workoutCount} rest days</span>
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-3xl border bg-card p-6 shadow-soft">
          <h2 className="text-xl font-semibold">Preferences</h2>
          <div className="mt-5 space-y-6">
            <div className="space-y-2">
              <Label>Fitness goal *</Label>
              <Select value={goal} onValueChange={(v) => setGoal(v as Goal)}>
                <SelectTrigger aria-label="Fitness goal" className="h-11 rounded-xl"><SelectValue placeholder="Select a goal" /></SelectTrigger>
                <SelectContent>{(Object.keys(GOAL_LABEL) as Goal[]).map((g) => <SelectItem key={g} value={g}>{GOAL_LABEL[g]}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Available workout days *</Label>
              <div className="flex flex-wrap gap-2">{DAYS.map((d) => <button type="button" key={d} aria-pressed={days.includes(d)} onClick={() => toggleDay(d)} className={chip(days.includes(d))}>{d}</button>)}</div>
            </div>
            <div className="space-y-2">
              <Label>Available equipment *</Label>
              <div className="flex flex-wrap gap-2">{(Object.keys(EQUIPMENT_LABEL) as Equipment[]).map((e) => <button type="button" key={e} aria-pressed={equipment.includes(e)} onClick={() => toggleEq(e)} className={chip(equipment.includes(e))}>{EQUIPMENT_LABEL[e]}</button>)}</div>
            </div>
            {errors.length > 0 && <ul role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{errors.map((e) => <li key={e}>• {e}</li>)}</ul>}
            <Button size="lg" onClick={generate} className="w-full rounded-xl sm:w-auto"><Wand2 /> Generate weekly plan</Button>
          </div>
        </section>
        <AiPanel goal={goal} days={days} equipment={equipment} />
      </div>

      <section className="mt-8">
        <h2 className="mb-4 text-2xl font-semibold">Weekly schedule</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plan.schedule.map((d) => (
            <DayCard key={d.day} day={d} equipment={plan.preferences.equipment} editing={editing === d.day}
              onEdit={() => setEditing(editing === d.day ? null : d.day)} onChange={updateDay} />
          ))}
        </div>
      </section>
    </>
  );
}

function DayCard({ day, equipment, editing, onEdit, onChange }: { day: PlanDay; equipment: Equipment[]; editing: boolean; onEdit: () => void; onChange: (d: PlanDay) => void }) {
  const options = filterByEquipment(EXERCISES, equipment);
  return (
    <article className={cn("flex flex-col rounded-2xl border p-4 shadow-soft", day.rest ? "bg-muted" : "bg-card")}>
      <div className="flex items-center justify-between">
        <span className="font-display text-lg font-semibold">{day.day}</span>
        <Button variant="ghost" size="icon" aria-label={`${editing ? "Done editing" : "Edit"} ${day.day}`} onClick={onEdit}>{editing ? <Check /> : <Pencil />}</Button>
      </div>
      {editing ? (
        <div className="mt-2 space-y-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={day.rest} onChange={(e) => onChange({ ...day, rest: e.target.checked, focus: e.target.checked ? "Rest & recovery" : "Workout", items: e.target.checked ? [] : day.items })} className="accent-primary" /> Rest day</label>
          {!day.rest && (
            <>
              <Input aria-label="Session focus" value={day.focus} onChange={(e) => onChange({ ...day, focus: e.target.value })} />
              {day.items.map((it, i) => (
                <div key={i} className="space-y-1 rounded-xl border p-2">
                  <select aria-label="Exercise" value={it.exerciseId} onChange={(e) => onChange({ ...day, items: day.items.map((x, j) => (j === i ? { ...x, exerciseId: e.target.value } : x)) })} className="w-full rounded-md border bg-card px-2 py-1.5 text-sm">
                    {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                  <div className="flex gap-1">
                    <Input aria-label="Target" value={it.target} onChange={(e) => onChange({ ...day, items: day.items.map((x, j) => (j === i ? { ...x, target: e.target.value } : x)) })} className="h-8 text-sm" />
                    <Button variant="ghost" size="icon" aria-label="Remove exercise" onClick={() => onChange({ ...day, items: day.items.filter((_, j) => j !== i) })}><Trash2 /></Button>
                  </div>
                </div>
              ))}
              {day.items.length < 6 && options[0] && (
                <Button variant="outline" size="sm" className="w-full" onClick={() => onChange({ ...day, items: [...day.items, { exerciseId: options[0]!.id, target: "2 × 10 reps" }] })}><Plus /> Add exercise</Button>
              )}
            </>
          )}
        </div>
      ) : day.rest ? (
        <div className="mt-3 flex flex-1 flex-col items-start gap-2 text-muted-foreground"><Moon className="size-5" /><p className="text-sm">Rest & recovery. A light walk or stretch is plenty.</p></div>
      ) : (
        <div className="mt-1">
          <Badge variant="secondary" className="rounded-full">{day.focus}</Badge>
          <ul className="mt-3 space-y-2">
            {day.items.map((it, i) => (
              <li key={i} className="text-sm"><p className="font-medium">{exerciseById(it.exerciseId)?.name ?? "Exercise"}</p><p className="text-muted-foreground">{it.target}</p></li>
            ))}
            {day.items.length === 0 && <li className="text-sm text-muted-foreground">No exercises yet — tap edit to add.</li>}
          </ul>
        </div>
      )}
    </article>
  );
}

function AiPanel({ goal, days, equipment }: { goal: Goal | ""; days: Day[]; equipment: Equipment[] }) {
  const suggest = useServerFn(suggestSchedule);
  const m = useMutation({ mutationFn: suggest });
  const ready = goal && days.length > 0 && equipment.length > 0;
  return (
    <section className="flex flex-col rounded-3xl border bg-secondary p-6 shadow-soft">
      <div className="flex items-center gap-2"><Sparkles className="size-5 text-primary" /><h2 className="text-xl font-semibold">AI schedule suggestion</h2></div>
      <p className="mt-1 text-sm text-muted-foreground">Get coaching tips for your current preferences.</p>
      <Button className="mt-4 rounded-xl" disabled={!ready || m.isPending}
        onClick={() => ready && m.mutate({ data: { goal, days: DAYS.filter((d) => days.includes(d)), equipment } })}>
        <Sparkles /> {m.isPending ? "Thinking…" : "Suggest a schedule"}
      </Button>
      {!ready && <p className="mt-2 text-xs text-muted-foreground">Pick a goal, days and equipment first.</p>}
      {m.isError && <p className="mt-3 text-sm text-destructive">Couldn't get a suggestion. Please try again.</p>}
      {m.data && (
        <div className="mt-4 rounded-2xl bg-card p-4">
          <Badge variant={m.data.source === "mock" ? "outline" : "default"} className="rounded-full">{m.data.source === "mock" ? "Mock AI suggestion — no AI service connected" : "Gemini suggestion"}</Badge>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{m.data.text}</p>
        </div>
      )}
    </section>
  );
}

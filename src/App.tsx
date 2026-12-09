/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from "react";
import { AiAssistantDrawer } from "./components/AiAssistantDrawer";
import { AppShell, type AppTab } from "./components/AppShell";
import { AuthLandingPage } from "./components/AuthLandingPage";
import { AuthModal } from "./components/AuthModal";
import { ExercisesView } from "./components/ExercisesView";
import { MyPlanView } from "./components/MyPlanView";
import { MyProgressView } from "./components/MyProgressView";
import { ToastProvider, useToast } from "./components/Toast";
import { WeeklyLogView } from "./components/WeeklyLogView";
import { generateSchedule } from "./lib/schedule";
import {
  createDefaultPlan,
  useCompletedLog,
  useExerciseCatalog,
  usePlan,
  useProgressStore,
  useSupabaseAuthAndHydration,
} from "./lib/store";
import {
  deleteCheckInFromSupabase,
  getDateForDayOfCurrentWeek,
  getDayFromDateInCurrentWeek,
  isSupabaseConfigured,
  recordCheckInToSupabase,
  recordCompletedWorkoutDay,
  removeCompletedWorkoutDay,
  saveUserPreferences,
} from "./lib/supabase";
import { GOAL_LABEL, type Day, type EffortLevel, type Exercise, type Preferences } from "./lib/types";

function PlannerApp() {
  const [activeTab, setActiveTab] = useState<AppTab>("plan");
  const [authOpen, setAuthOpen] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [plan, setPlan] = usePlan();
  const { completed, toggleDayComplete, mergeCompleted, clearLog } = useCompletedLog();
  const {
    entries,
    history,
    addEntry,
    deleteEntry,
    archiveWeek,
    deleteArchivedWeek,
  } = useProgressStore();
  const { catalog, remoteRows } = useExerciseCatalog();
  const toast = useToast();

  const handleHydratePreferences = useCallback(
    (prefs: Preferences, loadedCatalog: Exercise[]) => {
      setPlan({
        preferences: prefs,
        schedule:
          prefs.goal === plan.preferences.goal &&
          prefs.days.join(",") === plan.preferences.days.join(",") &&
          prefs.equipment.join(",") === plan.preferences.equipment.join(",")
            ? plan.schedule
            : generateSchedule(prefs, loadedCatalog),
      });
    },
    // Preserve custom local schedule edits when hydrated preferences already match
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan.preferences.goal, plan.preferences.days.join(","), plan.preferences.equipment.join(",")],
  );

  const { user, authLoading, remoteWorkouts, refreshWorkouts, signOut } = useSupabaseAuthAndHydration({
    catalog,
    entries,
    onHydratePreferences: handleHydratePreferences,
    onHydrateCompleted: mergeCompleted,
  });

  const handleSavePreferences = (prefs: Preferences) => {
    if (!user) return;
    void saveUserPreferences(user.id, prefs).catch((err) => {
      console.error("Failed to save preferences to Supabase:", err);
      toast.error("Saved locally, but couldn't sync preferences to Supabase");
    });
  };

  const handleToggleComplete = (day: Day) => {
    const nextDone = !completed[day];
    toggleDayComplete(day);

    if (!user) return;
    const date = getDateForDayOfCurrentWeek(day);
    const planDay = plan.schedule.find((d) => d.day === day);
    const items = planDay?.items ?? [];

    if (nextDone) {
      void recordCompletedWorkoutDay(user.id, date, items, catalog, remoteRows)
        .then(() => refreshWorkouts())
        .catch((err) => {
          console.error("Failed to log workout to Supabase:", err);
          toast.error("Saved locally, but couldn't sync workout to Supabase");
        });
    } else {
      const hasCheckInOnDate = entries.some((e) => e.date === date);
      void removeCompletedWorkoutDay(user.id, date, items, catalog, remoteRows, hasCheckInOnDate)
        .then(() => refreshWorkouts())
        .catch((err) => {
          console.error("Failed to update workout in Supabase:", err);
          toast.error("Updated locally, but couldn't update Supabase");
        });
    }
  };

  const handleAddEntry = (input: {
    date: string;
    effort: EffortLevel;
    minutes: number;
    note: string;
  }) => {
    addEntry(input);
    if (!user) return;
    void recordCheckInToSupabase(user.id, input.date, input.minutes)
      .then(() => refreshWorkouts())
      .catch((err) => {
        console.error("Failed to save check-in to Supabase:", err);
        toast.error("Check-in saved locally, but couldn't sync to Supabase");
      });
  };

  const handleDeleteEntry = (id: string) => {
    const target = entries.find((e) => e.id === id);
    deleteEntry(id);
    if (!user || !target) return;

    const matchingDay = getDayFromDateInCurrentWeek(target.date);
    const keepDayWorkoutIfCompleted = Boolean(matchingDay && completed[matchingDay]);
    void deleteCheckInFromSupabase(
      user.id,
      target.date,
      target.minutes,
      keepDayWorkoutIfCompleted,
    )
      .then(() => refreshWorkouts())
      .catch((err) => {
        console.error("Failed to remove check-in from Supabase:", err);
      });
  };

  const handleResetPlan = () => {
    const defaults = createDefaultPlan(catalog);
    setPlan(defaults);
    clearLog();
    setActiveTab("plan");
    if (user) {
      void saveUserPreferences(user.id, defaults.preferences).catch(() => {});
    }
    toast.success("Plan reset to default schedule");
  };

  const plannedWorkoutsCount = plan.schedule.filter((d) => !d.rest).length;
  const completedWorkoutsCount = plan.schedule.filter((d) => !d.rest && completed[d.day]).length;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">Loading your planner…</p>
      </div>
    );
  }

  if (isSupabaseConfigured && !user && !guestMode) {
    return <AuthLandingPage onContinueLocal={() => setGuestMode(true)} />;
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onResetPlan={handleResetPlan}
      userEmail={user?.email ?? null}
      authLoading={authLoading}
      goalLabel={GOAL_LABEL[plan.preferences.goal]}
      workoutSummary={`${completedWorkoutsCount} / ${plannedWorkoutsCount} workouts`}
      onOpenAuth={() => setAuthOpen(true)}
      onSignOut={() => {
        void signOut().then(() => {
          setGuestMode(false);
          toast.success("Signed out");
        });
      }}
    >
      {activeTab === "plan" && (
        <MyPlanView
          key={`${plan.preferences.goal}-${plan.preferences.days.join(",")}-${plan.preferences.equipment.join(",")}`}
          plan={plan}
          onChangePlan={setPlan}
          completed={completed}
          onToggleComplete={handleToggleComplete}
          catalog={catalog}
          onSavePreferences={handleSavePreferences}
        />
      )}
      {activeTab === "exercises" && (
        <ExercisesView plan={plan} onChangePlan={setPlan} catalog={catalog} />
      )}
      {activeTab === "log" && (
        <WeeklyLogView
          plan={plan}
          completed={completed}
          onToggleComplete={handleToggleComplete}
          onClearLog={() => {
            clearLog();
            toast.success("Weekly checkmarks cleared");
          }}
          onBackToPlan={() => setActiveTab("plan")}
          catalog={catalog}
        />
      )}
      {activeTab === "progress" && (
        <MyProgressView
          plan={plan}
          completed={completed}
          onToggleComplete={handleToggleComplete}
          onClearWeekCheckmarks={clearLog}
          entries={entries}
          history={history}
          onAddEntry={handleAddEntry}
          onDeleteEntry={handleDeleteEntry}
          onArchiveWeek={archiveWeek}
          onDeleteArchivedWeek={deleteArchivedWeek}
          catalog={catalog}
          remoteWorkouts={remoteWorkouts}
        />
      )}
      <AiAssistantDrawer preferences={plan.preferences} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </AppShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <PlannerApp />
    </ToastProvider>
  );
}

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, LogOut, User } from "lucide-react";
import { Button } from "./ui";
import { cn } from "../lib/utils";

export type AppTab = "plan" | "exercises" | "log" | "progress";

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onResetPlan: () => void;
  userEmail: string | null;
  authLoading?: boolean;
  goalLabel?: string;
  workoutSummary?: string;
  onOpenAuth: () => void;
  onSignOut: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: "plan", label: "My Plan" },
  { id: "exercises", label: "Exercises" },
  { id: "log", label: "Weekly Log" },
  { id: "progress", label: "My Progress" },
];

function getDisplayName(email: string): string {
  const local = email.split("@")[0] ?? email;
  return local.length > 18 ? `${local.slice(0, 16)}…` : local;
}

function getInitials(email: string): string {
  const local = (email.split("@")[0] ?? "U").replace(/[^a-zA-Z0-9]/g, "");
  return (local.slice(0, 2) || "U").toUpperCase();
}

export function AppShell({
  activeTab,
  onSelectTab,
  onResetPlan,
  userEmail,
  authLoading = false,
  goalLabel,
  workoutSummary,
  onOpenAuth,
  onSignOut,
  children,
}: AppShellProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!userEmail) setProfileOpen(false);
  }, [userEmail]);

  useEffect(() => {
    if (!profileOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [profileOpen]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border bg-card/95 backdrop-blur-sm relative z-30">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onSelectTab("plan")}
            className="font-display text-lg font-bold tracking-tight text-foreground whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-md"
          >
            PacePlan
          </button>

          <nav aria-label="Primary navigation" className="flex items-center gap-6 text-sm font-medium">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={cn(
                    "relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm",
                    active
                      ? "text-foreground font-semibold after:absolute after:inset-x-0 after:-bottom-[17px] after:h-0.5 after:bg-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {!authLoading &&
              (userEmail ? (
                <div ref={menuRef} className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={profileOpen}
                    onClick={() => setProfileOpen((prev) => !prev)}
                    className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-2.5 text-sm font-medium text-foreground whitespace-nowrap shrink-0 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    <span className="flex size-6 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                      {getInitials(userEmail)}
                    </span>
                    <span className="hidden sm:inline max-w-[140px] truncate">
                      {getDisplayName(userEmail)}
                    </span>
                    <ChevronDown className="size-3.5 text-muted-foreground" />
                  </button>

                  {profileOpen && (
                    <div
                      role="menu"
                      aria-label="Account profile"
                      className="absolute right-0 mt-2 w-72 rounded-2xl border border-border bg-card p-4 shadow-xl"
                    >
                      <div className="flex items-center gap-3 border-b border-border pb-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-sm font-bold text-primary">
                          {getInitials(userEmail)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-semibold text-foreground truncate">
                            {getDisplayName(userEmail)}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">{userEmail}</p>
                        </div>
                      </div>

                      <div className="space-y-2 py-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground">Account</span>
                          <span className="font-medium text-foreground">Synced with Supabase</span>
                        </div>
                        {goalLabel && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground">Goal</span>
                            <span className="font-medium text-foreground truncate max-w-[150px]">
                              {goalLabel}
                            </span>
                          </div>
                        )}
                        {workoutSummary && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground">This week</span>
                            <span className="font-medium text-foreground tabular-nums">
                              {workoutSummary}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="border-t border-border pt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full justify-center"
                          onClick={() => {
                            setProfileOpen(false);
                            onSignOut();
                          }}
                        >
                          <LogOut className="size-3.5" />
                          Sign out
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Button variant="ghost" size="sm" onClick={onOpenAuth}>
                  <User className="size-4" />
                  Sign in
                </Button>
              ))}
            <Button variant="outline" size="sm" onClick={onResetPlan}>
              Reset Plan
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-border bg-card/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-muted-foreground sm:px-6 lg:px-8">
          <span>Personal Fitness Planner</span>
          <span>
            {userEmail
              ? `Synced as ${userEmail}`
              : "Changes save automatically in your browser"}
          </span>
        </div>
      </footer>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <section className="mb-8 rounded-3xl bg-hero px-6 py-8 text-hero-foreground shadow-soft sm:px-10 sm:py-10">
      <p className="text-sm font-medium text-teal-300">{eyebrow}</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
        {subtitle}
      </p>
      {children}
    </section>
  );
}

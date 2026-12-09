import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Button, Input, Label } from "./ui";
import { useToast } from "./Toast";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { cn } from "../lib/utils";

interface AuthLandingPageProps {
  onContinueLocal: () => void;
}

export function AuthLandingPage({ onContinueLocal }: AuthLandingPageProps) {
  const toast = useToast();
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      if (mode === "signup") {
        const { data, error: authErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (authErr) throw authErr;
        if (data.session) {
          toast.success("Account created and signed in");
        } else {
          setMode("signin");
          setNotice(
            "Account created! Check your email to confirm your address before signing in (or disable 'Confirm email' in Supabase Dashboard → Authentication → Providers → Email).",
          );
        }
      } else {
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authErr) throw authErr;
        toast.success("Signed in");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      if (/email not confirmed/i.test(msg)) {
        setError(
          "Your email is not confirmed yet. Click the confirmation link in your inbox, or turn off 'Confirm email' in Supabase Dashboard → Authentication → Providers → Email.",
        );
      } else {
        setError(msg);
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border bg-card/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <span className="font-display text-lg font-bold tracking-tight text-foreground whitespace-nowrap shrink-0">
            PacePlan
          </span>
          <Button variant="ghost" size="sm" onClick={onContinueLocal}>
            Use without account
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full items-stretch gap-8 lg:grid-cols-[minmax(0,1fr)_440px]">
          <section className="flex flex-col justify-between rounded-3xl bg-hero p-8 text-hero-foreground shadow-soft sm:p-10">
            <div>
              <p className="text-sm font-medium text-teal-300">Personal Fitness Planner</p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Your week, made simple
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Create a modest, beginner-friendly weekly workout schedule tailored to your goal,
                available days, and equipment. Sign up once to sync your plan and workout logs
                across sessions.
              </p>
            </div>

            <div className="mt-8 border-t border-white/10 pt-6">
              <div className="grid gap-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="font-medium text-white">Editable weekly plan</p>
                  <p className="mt-1 text-xs text-slate-300">
                    Tailored splits with built-in rest days
                  </p>
                </div>
                <div>
                  <p className="font-medium text-white">Progress tracking</p>
                  <p className="mt-1 text-xs text-slate-300">
                    Check off workouts and log check-ins
                  </p>
                </div>
                <div>
                  <p className="font-medium text-white">AI Fitness Assistant</p>
                  <p className="mt-1 text-xs text-slate-300">
                    Ask questions and get beginner tips
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="flex flex-col justify-center rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setNotice(null);
                }}
                className={cn(
                  "rounded-lg py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  mode === "signup"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Sign up
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setNotice(null);
                }}
                className={cn(
                  "rounded-lg py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  mode === "signin"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Sign in
              </button>
            </div>

            <h2 className="mt-6 font-display text-2xl font-semibold text-foreground">
              {mode === "signup" ? "Create your account" : "Welcome back"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "signup"
                ? "Sign up once to save your preferences, workouts, and progress."
                : "Sign in to load your saved plan and workout history."}
            </p>

            {!isSupabaseConfigured ? (
              <div className="mt-5 space-y-3 rounded-2xl border border-border bg-muted/60 p-4 text-sm text-foreground">
                <p className="font-medium">Supabase credentials not configured</p>
                <p className="text-muted-foreground">
                  Continue without an account to use local browser storage, or configure your
                  Supabase environment variables first.
                </p>
                <Button className="w-full" onClick={onContinueLocal}>
                  Continue to planner
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="landing-email">Email</Label>
                  <Input
                    id="landing-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={pending}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="landing-password">Password</Label>
                  <Input
                    id="landing-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={pending}
                  />
                </div>

                {notice && (
                  <p
                    role="status"
                    className="rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5 text-sm text-foreground"
                  >
                    {notice}
                  </p>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
                  >
                    {error}
                  </p>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={pending}>
                  {pending
                    ? "Please wait…"
                    : mode === "signup"
                      ? "Create account"
                      : "Sign in"}
                  {!pending && <ArrowRight className="size-4" />}
                </Button>

                <button
                  type="button"
                  onClick={onContinueLocal}
                  className="w-full pt-1 text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Continue locally without syncing
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

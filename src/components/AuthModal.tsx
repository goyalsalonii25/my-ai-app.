import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button, Input, Label } from "./ui";
import { useToast } from "./Toast";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const toast = useToast();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      if (mode === "signin") {
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authErr) throw authErr;
        toast.success("Signed in");
        onClose();
      } else {
        const { data, error: authErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (authErr) throw authErr;
        if (data.session) {
          toast.success("Account created and signed in");
          onClose();
        } else {
          setMode("signin");
          setNotice(
            "Account created! Check your email to confirm your address before signing in (or turn off 'Confirm email' in Supabase Dashboard → Authentication → Providers → Email).",
          );
        }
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close sign in dialog"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === "signin" ? "Sign in to sync" : "Create account"}
        className="relative z-10 w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">
              {mode === "signin" ? "Sign in to sync" : "Create your account"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sync your preferences, workouts, and sets with Supabase.
            </p>
          </div>
          <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        {!isSupabaseConfigured ? (
          <div className="mt-5 space-y-3 rounded-2xl border border-border bg-muted/60 p-4 text-sm text-foreground">
            <p className="font-medium">Supabase environment variables not set</p>
            <p className="text-muted-foreground">
              Add <code className="font-mono text-xs">VITE_SUPABASE_URL</code> and{" "}
              <code className="font-mono text-xs">VITE_SUPABASE_PUBLISHABLE_KEY</code> to your
              environment to enable sign-in and database sync. Local browser storage remains active.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="auth-email">Email</Label>
              <Input
                id="auth-email"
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
              <Label htmlFor="auth-password">Password</Label>
              <Input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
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

            <Button type="submit" className="w-full" disabled={pending}>
              {pending
                ? "Please wait…"
                : mode === "signin"
                  ? "Sign in"
                  : "Create account"}
            </Button>

            <div className="text-center text-xs text-muted-foreground">
              {mode === "signin" ? (
                <>
                  Need an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signup");
                      setError(null);
                      setNotice(null);
                    }}
                    className="font-medium text-primary hover:underline"
                  >
                    Create one
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signin");
                      setError(null);
                      setNotice(null);
                    }}
                    className="font-medium text-primary hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

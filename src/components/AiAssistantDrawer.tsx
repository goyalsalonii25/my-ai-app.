import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageSquare, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { Button, Input } from "./ui";
import type { Preferences } from "../lib/types";
import { cn } from "../lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

const STARTER_PROMPTS = [
  "Suggest a gentle 20-minute beginner workout for today",
  "How should I warm up before strength exercises?",
  "What can I do on active rest days?",
];

export function AiAssistantDrawer({ preferences }: { preferences: Preferences }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, pending]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || pending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setDraft("");
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          context: preferences,
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || "Unable to get a response right now.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply!,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to get a response right now.");
    } finally {
      setPending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(draft);
  };

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="fixed right-4 bottom-4 z-40 h-11 rounded-full px-4 shadow-soft sm:right-6 sm:bottom-6"
      >
        <MessageSquare className="size-4" />
        AI Assistant
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close AI Assistant backdrop"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="AI Fitness Assistant"
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Sparkles className="size-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-semibold text-foreground truncate">
                    AI Assistant
                  </h2>
                  <p className="text-xs text-muted-foreground truncate">
                    Beginner fitness Q&A & workout ideas
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Clear conversation"
                    onClick={() => {
                      setMessages([]);
                      setError(null);
                    }}
                  >
                    <RotateCcw className="size-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close AI Assistant"
                  onClick={() => setOpen(false)}
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {messages.length === 0 ? (
                <div className="space-y-4 py-2">
                  <div className="rounded-2xl border border-border bg-secondary p-4">
                    <p className="text-sm font-medium text-foreground">
                      Ask anything about your workouts
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Get beginner-friendly exercise swaps, warm-up ideas, pacing advice, or
                      custom session suggestions matched to your current goal and equipment.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      Try asking
                    </p>
                    <div className="flex flex-col gap-2">
                      {STARTER_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt)}
                          className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-left text-sm text-foreground transition-colors hover:border-primary/50 hover:bg-muted/40"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col",
                      msg.role === "user" ? "items-end" : "items-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line",
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-muted/60 text-foreground",
                      )}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))
              )}

              {pending && (
                <div className="flex items-start">
                  <div className="rounded-2xl border border-border bg-muted/60 px-4 py-2.5 text-sm text-muted-foreground">
                    Thinking…
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/20 bg-destructive/5 px-3.5 py-2.5 text-xs text-destructive"
                >
                  {error}
                </p>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-border bg-card px-4 py-3"
            >
              <Input
                ref={inputRef}
                aria-label="Ask a fitness question"
                placeholder="Ask a fitness question..."
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={2000}
                disabled={pending}
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Send message"
                disabled={pending || !draft.trim()}
                className="size-10 shrink-0"
              >
                <Send className="size-4" />
              </Button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}

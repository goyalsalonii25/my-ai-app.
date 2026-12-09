import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GOAL_LABELS: Record<string, string> = {
  strength: "Build gentle strength",
  endurance: "Improve stamina & cardio",
  mobility: "Move better & stretch",
  general: "Stay active & feel good",
};

const EQUIPMENT_LABELS: Record<string, string> = {
  none: "No equipment",
  dumbbells: "Dumbbells",
  bands: "Resistance bands",
  mat: "Yoga mat",
  kettlebell: "Kettlebell",
};

const VALID_DAYS = new Set(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);

const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorStatus(err: unknown): number {
  if (typeof err === "object" && err !== null && "status" in err) {
    const status = Number((err as { status?: unknown }).status);
    if (!Number.isNaN(status)) return status;
  }
  const message = err instanceof Error ? err.message : String(err ?? "");
  if (/\b429\b|RESOURCE_EXHAUSTED|quota/i.test(message)) return 429;
  if (/\b503\b|UNAVAILABLE/i.test(message)) return 503;
  return 500;
}

function isTransientUnavailableError(err: unknown): boolean {
  if (getErrorStatus(err) === 503) return true;
  const message = err instanceof Error ? err.message : String(err ?? "");
  return /503|UNAVAILABLE|high demand|temporarily unavailable|overloaded/i.test(message);
}

function isRateLimitOrQuotaError(err: unknown): boolean {
  if (getErrorStatus(err) === 429) return true;
  const message = err instanceof Error ? err.message : String(err ?? "");
  return /429|RESOURCE_EXHAUSTED|exceeded your current quota|rate.?limit/i.test(message);
}

function formatGeminiError(err: unknown, fallbackMessage: string): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? "");

  if (isRateLimitOrQuotaError(err)) {
    const retryMatch = rawMessage.match(/Please retry in ([^."\\]+)/i);
    const retryHint = retryMatch ? ` Retry in ${retryMatch[1].trim()}.` : "";
    return {
      status: 429,
      message: `Gemini API free-tier quota was exceeded for the current key.${retryHint} Wait for the quota to reset or choose a billing-enabled key in Settings > Secrets.`,
    };
  }

  if (isTransientUnavailableError(err)) {
    return {
      status: 503,
      message: "The AI service is temporarily busy. Please try again in a moment.",
    };
  }

  try {
    const parsed = JSON.parse(rawMessage) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return { status: getErrorStatus(err), message: parsed.error.message };
    }
  } catch {
    // Raw message is not JSON
  }

  return {
    status: getErrorStatus(err),
    message: rawMessage || fallbackMessage,
  };
}

async function generateWithRetryAndFallback(
  ai: GoogleGenAI,
  request: {
    contents: Parameters<GoogleGenAI["models"]["generateContent"]>[0]["contents"];
    systemInstruction: string;
  },
) {
  const delaysMs = [400, 900];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
    try {
      return await ai.models.generateContent({
        model: PRIMARY_MODEL,
        contents: request.contents,
        config: { systemInstruction: request.systemInstruction },
      });
    } catch (err) {
      lastError = err;
      if (isRateLimitOrQuotaError(err)) {
        break;
      }
      if (!isTransientUnavailableError(err)) {
        throw err;
      }
      if (attempt < delaysMs.length) {
        await sleep(delaysMs[attempt]!);
      }
    }
  }

  console.warn(
    `Primary model ${PRIMARY_MODEL} unavailable or quota-limited; falling back to ${FALLBACK_MODEL}.`,
  );

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent({
        model: FALLBACK_MODEL,
        contents: request.contents,
        config: { systemInstruction: request.systemInstruction },
      });
    } catch (err) {
      lastError = err;
      if (!isTransientUnavailableError(err) || attempt === 1) {
        throw err;
      }
      await sleep(500);
    }
  }

  throw lastError;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.post("/api/suggest-schedule", async (req: Request, res: Response) => {
    try {
      const { goal, days, equipment } = req.body ?? {};

      if (typeof goal !== "string" || !(goal in GOAL_LABELS)) {
        res.status(400).json({ error: "Please choose a valid fitness goal." });
        return;
      }
      if (!Array.isArray(days) || days.length === 0 || days.length > 6 || !days.every((d) => typeof d === "string" && VALID_DAYS.has(d))) {
        res.status(400).json({ error: "Please select between 1 and 6 valid workout days." });
        return;
      }
      if (!Array.isArray(equipment) || equipment.length === 0 || !equipment.every((e) => typeof e === "string" && e in EQUIPMENT_LABELS)) {
        res.status(400).json({ error: "Please select at least one equipment option." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Gemini API key is missing. Add GEMINI_API_KEY in Settings > Secrets to enable AI suggestions.",
        });
        return;
      }

      const ai = getGeminiClient();
      const goalText = GOAL_LABELS[goal];
      const equipmentText = equipment.map((e) => EQUIPMENT_LABELS[e]).join(", ");
      const daysText = days.join(", ");

      const prompt = [
        `Goal: ${goalText}`,
        `Workout days: ${daysText} (${days.length} days per week, ${7 - days.length} rest days)`,
        `Available equipment: ${equipmentText}`,
        "",
        "Give a concise, encouraging, beginner-friendly coaching note and suggested weekly split (about 120–160 words). Include:",
        "1) How to pace the selected days so recovery feels easy.",
        "2) A brief focus per selected day using only the listed equipment.",
        "3) One gentle form or consistency tip for week one.",
        "Use plain text with short lines, no markdown headings or asterisks.",
      ].join("\n");

      const response = await generateWithRetryAndFallback(ai, {
        contents: prompt,
        systemInstruction:
          "You are a calm, practical personal fitness coach for beginners. Keep guidance modest, realistic, safe, and free of hype or jargon.",
      });

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({ error: "No suggestion returned by the AI model." });
        return;
      }

      res.json({ source: "gemini", text });
    } catch (err) {
      const { status, message } = formatGeminiError(
        err,
        "Unexpected error generating schedule suggestion.",
      );
      console.error("Error in /api/suggest-schedule:", err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    try {
      const { messages, context } = req.body ?? {};

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: "Please provide at least one message." });
        return;
      }

      const recentMessages = messages.slice(-16);
      const validMessages = recentMessages.every(
        (m) =>
          m &&
          typeof m === "object" &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.text === "string" &&
          m.text.trim().length > 0 &&
          m.text.length <= 2000,
      );

      if (!validMessages) {
        res.status(400).json({ error: "Invalid chat message format or message too long." });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Gemini API key is missing. Add GEMINI_API_KEY in Settings > Secrets to use the AI Assistant.",
        });
        return;
      }

      const contextLines: string[] = [];
      if (context && typeof context === "object") {
        if (typeof context.goal === "string" && context.goal in GOAL_LABELS) {
          contextLines.push(`User goal: ${GOAL_LABELS[context.goal]}`);
        }
        if (Array.isArray(context.days) && context.days.length > 0) {
          const safeDays = context.days.filter((d: unknown) => typeof d === "string" && VALID_DAYS.has(d));
          if (safeDays.length > 0) contextLines.push(`Workout days: ${safeDays.join(", ")}`);
        }
        if (Array.isArray(context.equipment) && context.equipment.length > 0) {
          const safeEq = context.equipment
            .filter((e: unknown) => typeof e === "string" && e in EQUIPMENT_LABELS)
            .map((e: string) => EQUIPMENT_LABELS[e]);
          if (safeEq.length > 0) contextLines.push(`Equipment: ${safeEq.join(", ")}`);
        }
      }

      const systemInstruction = [
        "You are a calm, supportive personal fitness assistant for beginners using Personal Fitness Planner.",
        "Answer fitness-related questions clearly, offer beginner-friendly workout suggestions, and prioritize safe form, gradual progression, and rest days.",
        "Keep answers concise and readable in plain text (short paragraphs or simple bulleted lines without heavy markdown syntax).",
        contextLines.length > 0 ? `Current user preferences:\n${contextLines.join("\n")}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const ai = getGeminiClient();
      const contents = recentMessages.map((m: { role: "user" | "assistant"; text: string }) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text.trim() }],
      }));

      const response = await generateWithRetryAndFallback(ai, {
        contents,
        systemInstruction,
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: "No response returned by the AI model." });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const { status, message } = formatGeminiError(
        err,
        "Unexpected error contacting AI Assistant.",
      );
      console.error("Error in /api/chat:", err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Personal Fitness Planner server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

import "server-only";
import { z } from "zod";
import {
  ruleAnalyze,
  type AnalysisResult,
  type ThemeRef,
} from "./ai-rules";

export type { AnalysisResult, ThemeRef } from "./ai-rules";
export { ruleAnalyze, DEFAULT_THEME_KEYWORDS } from "./ai-rules";

const OLLAMA_BASE_URL =
  process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "llama3.2";

const llmSchema = z.object({
  sentiment: z.enum(["positive", "neutral", "negative"]),
  summary: z.string().max(280),
  themes: z.array(z.string()).max(6),
  confidence: z.number().min(0).max(1),
});

export async function isOllamaAvailable(timeoutMs = 800): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: ctrl.signal,
      cache: "no-store",
    });
    clearTimeout(t);
    return res.ok;
  } catch {
    return false;
  }
}

async function llmAnalyze(
  comment: string,
  themes: ThemeRef[],
): Promise<AnalysisResult | null> {
  const themeList = themes.map((t) => t.name).join(", ") || "(none yet)";
  const system =
    "You are a customer-feedback analyst. Analyze the comment and respond with " +
    "strict JSON only. Choose themes from the provided list when they fit; you " +
    "may propose a concise new theme (1-2 words) if none match.";
  const prompt = `Existing themes: ${themeList}

Comment: """${comment}"""

Respond with JSON of shape:
{"sentiment":"positive|neutral|negative","summary":"<=200 chars","themes":["..."],"confidence":0.0-1.0}`;

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 30000);
    const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctrl.signal,
      cache: "no-store",
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        format: "json",
        options: { temperature: 0.1 },
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const data = (await res.json()) as { message?: { content?: string } };
    const content = data.message?.content;
    if (!content) return null;
    const parsed = llmSchema.safeParse(JSON.parse(content));
    if (!parsed.success) return null;

    const byLower = new Map(themes.map((t) => [t.name.toLowerCase(), t.name]));
    const snapped = parsed.data.themes
      .map((name) => byLower.get(name.toLowerCase()) ?? name.trim())
      .filter(Boolean)
      .slice(0, 6);

    return {
      sentiment: parsed.data.sentiment,
      summary: parsed.data.summary,
      themes: [...new Set(snapped)],
      confidence: parsed.data.confidence,
      source: "llm",
    };
  } catch {
    return null;
  }
}

/**
 * Analyze a single comment. Tries Ollama first (when available) and falls back
 * to deterministic rules so the feature works with zero external dependencies.
 */
export async function analyzeComment(
  comment: string,
  themes: ThemeRef[],
  opts: { preferLlm?: boolean } = {},
): Promise<AnalysisResult> {
  const trimmed = comment.trim();
  if (!trimmed) {
    return {
      sentiment: "neutral",
      summary: "",
      themes: [],
      confidence: 0,
      source: "rules",
    };
  }

  const useLlm = opts.preferLlm ?? (await isOllamaAvailable());
  if (useLlm) {
    const llm = await llmAnalyze(trimmed, themes);
    if (llm) return llm;
  }
  return ruleAnalyze(trimmed, themes);
}

export const AI_CONFIG = { OLLAMA_BASE_URL, OLLAMA_MODEL };

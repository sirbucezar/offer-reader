import { groq } from "@ai-sdk/groq";
import { MODEL_ID, FALLBACK_MODEL_ID } from "./prompt";

export const model = groq(MODEL_ID);

/** Primary first. Each Groq model has its own free-tier quota, so a busy primary falls back to the smaller one. */
export const MODEL_CHAIN = [
  { id: MODEL_ID, model: groq(MODEL_ID) },
  { id: FALLBACK_MODEL_ID, model: groq(FALLBACK_MODEL_ID) },
];

export const providerOptions = {
  groq: { structuredOutputs: true, strictJsonSchema: true, reasoningEffort: "low" },
} as const;

/** Groq free tier returns 429 when its limits are hit. */
export function isRateLimit(err: unknown): boolean {
  const e = err as { statusCode?: number; status?: number; message?: string; cause?: unknown } | undefined;
  if (!e) return false;
  if (e.statusCode === 429 || e.status === 429) return true;
  if (typeof e.message === "string" && /rate.?limit|429|too many requests/i.test(e.message)) return true;
  return e.cause ? isRateLimit(e.cause) : false;
}

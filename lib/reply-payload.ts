import { FIELD_KEYS, type FieldKey } from "./schema";
import { LABELS, formatValue } from "./fields";
import type { MissingItem } from "./missing";
import { verifyQuote } from "./verify";

export type ReplyBody = {
  language: string;
  known: Record<string, string>;
  missing: string[];
  watchOuts: string[];
};

type MemoLike = Partial<Record<FieldKey, { value?: unknown; quote?: string | null } | undefined>> & {
  language?: string;
  watchOuts?: ({ issue?: string } | undefined)[];
};

/** Only terms whose quote is really in the email are restated in the reply. */
export function buildReplyBody(memo: MemoLike, missing: MissingItem[], source: string): ReplyBody {
  const known: Record<string, string> = {};
  for (const k of FIELD_KEYS) {
    const f = memo[k];
    if (f?.value === null || f?.value === undefined || f.value === "") continue;
    if (verifyQuote(f.quote, source) === "unverified") continue;
    if (k === "currency") continue;
    known[LABELS[k]] = formatValue(k, f.value, memo.currency?.value);
  }
  return {
    language: memo.language ?? "en",
    known,
    // Key terms, plus the money-related nice-to-haves. Asking for everything makes a reply nobody answers.
    missing: missing.filter((m) => m.level === "key" || m.key === "deposit" || m.key === "paymentTerms").map((m) => m.ask),
    watchOuts: (memo.watchOuts ?? []).map((w) => w?.issue ?? "").filter(Boolean),
  };
}

const clip = (s: unknown, n: number) => String(s).slice(0, n);

export function replyPrompt(body: Partial<ReplyBody>): string {
  const language = /^[a-z]{2}$/.test(body.language ?? "") ? body.language : "en";
  const known = Object.entries(body.known ?? {})
    .slice(0, 40)
    .map(([k, v]) => `- ${clip(k, 40)}: ${clip(v, 200)}`)
    .join("\n");
  const missing = (body.missing ?? []).slice(0, 20).map((m) => `- ${clip(m, 200)}`).join("\n");
  const unclear = (body.watchOuts ?? []).slice(0, 10).map((w) => `- ${clip(w, 300)}`).join("\n");
  return `Language: ${language}\n\nKnown terms:\n${known || "- (none)"}\n\nMissing, ask for these:\n${missing || "- (none)"}\n\nUnclear, ask to clarify:\n${unclear || "- (none)"}`;
}

export function buildReplyPayload(memo: MemoLike, missing: MissingItem[], source: string) {
  const body = buildReplyBody(memo, missing, source);
  return { body, prompt: replyPrompt(body) };
}

/**
 * Deterministic clean-up after the model, shared by the live page, evals and precompute.
 * Code fixes what code can check; the model is only trusted for reading.
 */
import type { FieldKey } from "./schema";

type F = { value?: unknown; quote?: string | null } | undefined;
type MemoLike = Partial<Record<FieldKey, F>> & Record<string, unknown>;

// Derived fields borrow the quote of the line they were derived from.
const QUOTE_FROM: Partial<Record<FieldKey, FieldKey[]>> = {
  dealType: ["feeAmount", "versusTerms"],
  currency: ["feeAmount"],
  feeBasis: ["flights", "hotel", "feeAmount"],
  country: ["city", "venue"],
};

export function normaliseMemo<T extends MemoLike>(memo: T, today: string): T {
  const m = { ...memo } as MemoLike;

  // A show date with no year written in the email is the next occurrence of that day.
  // Resolved here, not by the model (it sometimes picks a past or far-future year).
  const d = m.date;
  if (typeof d?.value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.value) && !/\b20\d\d\b/.test(d.quote ?? "")) {
    const md = d.value.slice(4);
    let year = Number(today.slice(0, 4));
    if (`${year}${md}` < today) year += 1;
    if (`${year}${md}` !== d.value) m.date = { ...d, value: `${year}${md}` };
  }

  for (const [k, sources] of Object.entries(QUOTE_FROM) as [FieldKey, FieldKey[]][]) {
    const f = m[k];
    if (f && f.value !== null && f.value !== undefined && !f.quote) {
      const src = sources.map((s) => m[s]?.quote).find(Boolean);
      if (src) m[k] = { ...f, quote: src };
    }
  }

  return m as T;
}

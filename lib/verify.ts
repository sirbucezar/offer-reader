/**
 * Quote verification: the hallucination guard.
 * A field is only shown as fact if the sentence the model cites is really in the email.
 */
export type QuoteStatus = "exact" | "approx" | "unverified";

export function normalise(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’‚‛`´]/g, "'")
    .replace(/[“”„«»]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/[  ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(s: string): string[] {
  return normalise(s)
    .split(/[^\p{L}\p{N}@.€£$%]+/u)
    .map((t) => t.replace(/^[.]+|[.]+$/g, ""))
    .filter(Boolean);
}

export function verifyQuote(quote: string | null | undefined, source: string): QuoteStatus {
  if (!quote || !quote.trim()) return "unverified";
  const q = normalise(quote);
  const src = normalise(source);
  if (src.includes(q)) return "exact";
  const qt = tokens(quote);
  if (qt.length === 0) return "unverified";
  const st = new Set(tokens(source));
  const hit = qt.filter((t) => st.has(t)).length;
  return hit / qt.length >= 0.8 ? "approx" : "unverified";
}

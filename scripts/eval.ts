/**
 * Runs the synthetic test set through the same extraction the live app uses and scores it.
 *   pnpm eval              all cases
 *   pnpm eval en-04 fr-03  only ids containing these strings
 * Writes data/eval-results.json (shown on /how).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { TESTSET, TEST_DATE, type TestCase } from "../data/testset";
import { extractMemo } from "../lib/extract";
import { verifyQuote } from "../lib/verify";
import { FIELD_KEYS, type DealMemo, type FieldKey } from "../lib/schema";
import { MODEL_ID } from "../lib/prompt";

const STRUCTURED = ["artist", "date", "city", "venue", "capacity", "setTime", "dealType", "feeAmount", "currency", "feeBasis", "holdType"] as const;
const DELAY_MS = Number(process.env.EVAL_DELAY_MS ?? 2500);

const fold = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

function matches(field: string, got: unknown, want: unknown): boolean {
  if (want === null) return got === null || got === undefined || got === "";
  if (got === null || got === undefined) return false;
  if (typeof want === "number") return Number(got) === want;
  const g = fold(String(got));
  const w = fold(String(want));
  if (field === "setTime") return g.replace(/^(\d):/, "0$1:").startsWith(w);
  if (field === "artist" || field === "venue" || field === "city") return g === w || g.includes(w) || w.includes(g);
  return g === w;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type CaseResult = {
  id: string; lang: string; kind: string; ms: number; inputTokens: number; outputTokens: number;
  structured: { field: string; ok: boolean; got: unknown; want: unknown }[];
  presence: { field: string; ok: boolean; want: "present" | "absent"; got: unknown }[];
  quotes: { checked: number; unverified: number; approx: number };
  trap?: { caught: boolean; watchOuts: string[] };
  error?: string;
};

async function runCase(tc: TestCase): Promise<CaseResult> {
  const base = { id: tc.id, lang: tc.lang, kind: tc.kind };
  let out;
  for (let attempt = 0; ; attempt++) {
    try {
      out = await extractMemo(tc.email, TEST_DATE);
      break;
    } catch (e) {
      const msg = (e as Error).message ?? String(e);
      if (attempt < 3 && /rate|429|limit/i.test(msg)) {
        await sleep(20000 * (attempt + 1));
        continue;
      }
      return { ...base, ms: 0, inputTokens: 0, outputTokens: 0, structured: [], presence: [], quotes: { checked: 0, unverified: 0, approx: 0 }, error: msg.slice(0, 200) };
    }
  }
  const memo = out.memo as DealMemo;

  const structured = STRUCTURED.filter((f) => f in tc.expected).map((f) => {
    const want = tc.expected[f];
    const got = (memo[f as FieldKey] as { value: unknown })?.value ?? null;
    const ok = Array.isArray(want) ? want.some((w) => matches(f, got, w)) : matches(f, got, want);
    return { field: f, ok, got, want };
  });

  const presence = [
    ...(tc.present ?? []).map((f) => ({ f, want: "present" as const })),
    ...(tc.absent ?? []).map((f) => ({ f, want: "absent" as const })),
  ].map(({ f, want }) => {
    const got = (memo[f as FieldKey] as { value: unknown })?.value ?? null;
    const filled = got !== null && got !== "";
    return { field: f, want, got, ok: want === "present" ? filled : !filled };
  });

  let checked = 0, unverified = 0, approx = 0;
  for (const k of FIELD_KEYS) {
    const fld = memo[k] as { value: unknown; quote: string | null };
    if (fld?.value === null || fld?.value === undefined) continue;
    checked++;
    const s = verifyQuote(fld.quote, tc.email);
    if (s === "unverified") unverified++;
    if (s === "approx") approx++;
  }

  const res: CaseResult = { ...base, ms: out.ms, inputTokens: out.inputTokens, outputTokens: out.outputTokens, structured, presence, quotes: { checked, unverified, approx } };
  if (tc.trap) res.trap = { caught: (memo.watchOuts ?? []).length > 0, watchOuts: (memo.watchOuts ?? []).map((w) => w.issue) };
  return res;
}

const pct = (a: number, b: number) => (b === 0 ? null : Math.round((1000 * a) / b) / 10);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

async function main() {
  if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY missing (put it in .env.local)");
  const filters = process.argv.slice(2);
  const cases = filters.length ? TESTSET.filter((t) => filters.some((f) => t.id.includes(f))) : TESTSET;
  const outUrl = new URL(process.env.EVAL_OUT ?? "../data/eval-results.json", import.meta.url);
  let results: CaseResult[] = [];
  for (const [i, tc] of cases.entries()) {
    const r = await runCase(tc);
    results.push(r);
    if (r.error && /tokens per day/i.test(r.error)) {
      console.log(`Daily free-tier quota reached at ${tc.id}; stopping. Re-run later with EVAL_MERGE=1.`);
      break;
    }
    const s = r.structured.filter((x) => x.ok).length;
    const p = r.presence.filter((x) => x.ok).length;
    const misses = [...r.structured, ...r.presence].filter((x) => !x.ok).map((x) => `${x.field}=${JSON.stringify(x.got)}`);
    console.log(
      `${String(i + 1).padStart(2)}/${cases.length} ${tc.id.padEnd(24)} ${r.error ? "ERROR " + r.error : `struct ${s}/${r.structured.length} · presence ${p}/${r.presence.length} · unverified ${r.quotes.unverified}/${r.quotes.checked}${r.trap ? ` · trap ${r.trap.caught ? "caught" : "MISSED"}` : ""} · ${r.ms}ms`}${misses.length ? "\n      ✗ " + misses.join(", ") : ""}`,
    );
    if (i < cases.length - 1) await sleep(DELAY_MS);
  }

  // EVAL_MERGE=1: keep earlier results for cases not re-run (e.g. after hitting the daily quota).
  if (process.env.EVAL_MERGE && existsSync(outUrl)) {
    const prev = JSON.parse(readFileSync(outUrl, "utf8")).results as CaseResult[];
    const fresh = new Map(results.filter((r) => !r.error).map((r) => [r.id, r]));
    const merged = prev.map((r) => fresh.get(r.id) ?? r);
    for (const r of fresh.values()) if (!merged.some((m) => m.id === r.id)) merged.push(r);
    results = merged;
  }
  const ok = results.filter((r) => !r.error);
  const all = <T,>(f: (r: CaseResult) => T[]) => ok.flatMap(f);
  const structured = all((r) => r.structured);
  const presence = all((r) => r.presence);
  const perField: Record<string, { ok: number; n: number; pct: number | null }> = {};
  for (const x of [...structured, ...presence]) {
    perField[x.field] ??= { ok: 0, n: 0, pct: null };
    perField[x.field].n++;
    if (x.ok) perField[x.field].ok++;
  }
  for (const v of Object.values(perField)) v.pct = pct(v.ok, v.n);
  const traps = ok.filter((r) => r.trap);
  const quotesChecked = ok.reduce((a, r) => a + r.quotes.checked, 0);
  const quotesUnverified = ok.reduce((a, r) => a + r.quotes.unverified, 0);
  const missingTP = presence.filter((x) => x.want === "absent" && x.ok).length;
  const missingFN = presence.filter((x) => x.want === "absent" && !x.ok).length;
  const missingFP = presence.filter((x) => x.want === "present" && !x.ok).length;

  const summary = {
    model: MODEL_ID,
    ranAt: new Date().toISOString(),
    cases: results.length,
    errors: results.length - ok.length,
    structuredAccuracy: pct(structured.filter((x) => x.ok).length, structured.length),
    presenceAccuracy: pct(presence.filter((x) => x.ok).length, presence.length),
    missingTerms: { precision: pct(missingTP, missingTP + missingFP), recall: pct(missingTP, missingTP + missingFN) },
    unverifiedQuoteRate: pct(quotesUnverified, quotesChecked),
    trapsCaught: `${traps.filter((r) => r.trap!.caught).length}/${traps.length}`,
    medianMs: median(ok.map((r) => r.ms)),
    medianInputTokens: median(ok.map((r) => r.inputTokens)),
    medianOutputTokens: median(ok.map((r) => r.outputTokens)),
    byLanguage: Object.fromEntries(
      ["en", "fr", "de", "es", "nl"].map((l) => {
        const xs = ok.filter((r) => r.lang === l).flatMap((r) => [...r.structured, ...r.presence]);
        return [l, pct(xs.filter((x) => x.ok).length, xs.length)];
      }),
    ),
    perField,
  };
  writeFileSync(outUrl, JSON.stringify({ summary, results }, null, 2) + "\n");
  console.log("\n" + JSON.stringify({ ...summary, perField: undefined }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

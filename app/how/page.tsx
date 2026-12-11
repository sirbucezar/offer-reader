import type { Metadata } from "next";
import Link from "next/link";
import evalData from "@/data/eval-results.json";
import { LABELS } from "@/lib/fields";
import type { FieldKey } from "@/lib/schema";
import { MODEL_LABEL } from "@/lib/prompt";

export const metadata: Metadata = { title: "How Offer Reader works" };

// Fill these in before sending.
const REPO_URL = "https://github.com/";
const CV_URL = "/cv.pdf";
const SITE_URL = "https://cezarsirbu.dev";

type Summary = {
  model: string;
  ranAt: string;
  cases: number;
  errors: number;
  structuredAccuracy: number | null;
  presenceAccuracy: number | null;
  missingTerms: { precision: number | null; recall: number | null };
  unverifiedQuoteRate: number | null;
  trapsCaught: string;
  medianMs: number;
  medianInputTokens: number;
  medianOutputTokens: number;
  byLanguage: Record<string, number | null>;
  perField: Record<string, { ok: number; n: number; pct: number | null }>;
};
type Check = { field: string; ok: boolean; got: unknown; want: unknown };
type Result = { id: string; structured: Check[]; presence: Check[]; trap?: { caught: boolean } };

const data = evalData as unknown as { summary: Summary | null; results: Result[] };
const LANG: Record<string, string> = { en: "English", fr: "French", de: "German", es: "Spanish", nl: "Dutch" };

function show(v: unknown): string {
  if (v === null || v === undefined || v === "") return "nothing";
  if (Array.isArray(v)) return v.map(show).join(" or ");
  if (v === "present") return "filled in";
  if (v === "absent") return "left empty";
  return String(v);
}

export default function How() {
  const s = data.summary;
  const failures = data.results
    .flatMap((r) => [...r.structured, ...r.presence].filter((c) => !c.ok).map((c) => ({ id: r.id, ...c })))
    .slice(0, 6);
  const missedTraps = data.results.filter((r) => r.trap && !r.trap.caught).map((r) => r.id);
  const fields = s
    ? Object.entries(s.perField)
        .filter(([, v]) => v.n > 0)
        .sort((a, b) => (a[1].pct ?? 0) - (b[1].pct ?? 0))
    : [];

  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-20 pt-6 sm:pt-10">
      <header className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        <Link href="/" className="text-fg">
          ← Offer Reader
        </Link>
        <span>How it works</span>
      </header>

      <h1 className="mt-12 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
        A booking shouldn&apos;t live in twelve tabs.
        <br />
        <span className="text-muted">Most of those tabs start as an email.</span>
      </h1>

      <Section title="Why this, for Bridgent">
        <p>
          Every booking tool hits the same wall on day one: the deals people already have live in inboxes,
          WhatsApp threads and spreadsheets. Until those are inside the product, a promoter or agent gets no value
          from it. Typing them in by hand is where adoption dies.
        </p>
        <p>
          Offer Reader is the smallest version of the fix: paste the email, get a structured deal in the shape a
          booking pipeline needs (offer, hold, fee, deal type, travel, radius, expiry), with every term traced
          back to the sentence it came from. The same engine reads spreadsheets, riders and EPKs. That last one
          feeds a Discovery database.
        </p>
      </Section>

      <Section title="How it works">
        <ol className="space-y-3">
          {[
            ["Extract", `One call to ${MODEL_LABEL} with a strict JSON schema: 30 fields, each with its value and a verbatim quote. Streamed, so the memo fills in live. The prompt knows booking language: plus-plus vs all-in vs landed, versus deals, radius clauses, holds, and that in a thread the latest terms win.`],
            ["Verify", "Every quote is checked against the pasted text in code, not by the model. Exact match, close match, or not found. A term without a real source is shown as a warning, never as fact. This is the hallucination guard."],
            ["What's missing", "A fixed checklist, not a model guess, so it's predictable and explainable. It knows the context: an all-in fee doesn't need a hotel line, a landed fee doesn't need flights, a versus deal needs its percentage."],
            ["Reply", "Only on request, a second short call writes the email back in the offer's language. It only restates terms that passed verification and only asks for what's missing or unclear. The original email is not sent again."],
          ].map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[28px_1fr] gap-2">
              <span className="font-mono text-[12px] text-acid">0{i + 1}</span>
              <span>
                <strong className="font-semibold text-fg">{t}.</strong> {d}
              </span>
            </li>
          ))}
        </ol>
        <p>Nothing is stored or logged. No database, no accounts. Privacy is part of the design, not a setting.</p>
      </Section>

      <Section title="How well it works">
        {!s ? (
          <p>Eval results will appear here after the first run.</p>
        ) : (
          <>
            <p>
              Measured on {s.cases} synthetic offers in 5 languages (formal agency offers, casual promoter emails,
              forwarded threads with counter-offers, notes) written to include the traps that matter: two fees in one
              thread, a set that runs past curfew, a deposit due after the show, an unclear currency. All artists and
              venues in them are fictional.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label="Key fields exact" value={`${s.structuredAccuracy ?? "–"}%`} />
              <Stat label="Terms found / left empty correctly" value={`${s.presenceAccuracy ?? "–"}%`} />
              <Stat label="Quotes not found in email" value={`${s.unverifiedQuoteRate ?? "–"}%`} />
              <Stat label="Missing terms: precision" value={`${s.missingTerms.precision ?? "–"}%`} />
              <Stat label="Missing terms: recall" value={`${s.missingTerms.recall ?? "–"}%`} />
              <Stat label="Hidden traps raised" value={s.trapsCaught} />
              <Stat label="Median time per offer" value={`${(s.medianMs / 1000).toFixed(1)}s`} />
              <Stat label="Tokens per offer (in / out)" value={`${s.medianInputTokens} / ${s.medianOutputTokens}`} />
              <Stat label="Running cost" value="€0 (free tier)" />
            </div>

            <h3 className="pt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">By language</h3>
            <p className="font-mono text-[13px]">
              {Object.entries(s.byLanguage)
                .map(([l, v]) => `${LANG[l]} ${v ?? "–"}%`)
                .join(" · ")}
            </p>

            <h3 className="pt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">By field, weakest first</h3>
            <ul className="divide-y divide-line rounded-xl border border-line bg-panel text-[13px]">
              {fields.map(([f, v]) => (
                <li key={f} className="flex justify-between px-4 py-2">
                  <span>{LABELS[f as FieldKey] ?? f}</span>
                  <span className={`font-mono ${v.pct !== null && v.pct < 90 ? "text-warn" : "text-muted"}`}>
                    {v.ok}/{v.n}
                  </span>
                </li>
              ))}
            </ul>

            <h3 className="pt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Where it fails</h3>
            {failures.length === 0 && missedTraps.length === 0 ? (
              <p>No failures on this run. The test set is small, so that says more about the test set than the model.</p>
            ) : (
              <ul className="space-y-1.5 text-[13px]">
                {failures.map((f, i) => (
                  <li key={i}>
                    <span className="font-mono text-faint">{f.id}</span> · {LABELS[f.field as FieldKey] ?? f.field}: expected{" "}
                    {show(f.want)}, got {show(f.got)}
                  </li>
                ))}
                {missedTraps.map((id) => (
                  <li key={id}>
                    <span className="font-mono text-faint">{id}</span> · hidden conflict not raised as a watch-out
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[12px] text-faint">
              Run {new Date(s.ranAt).toISOString().slice(0, 10)} on {s.model}. Reproduce with <code>pnpm eval</code>.
            </p>
          </>
        )}
      </Section>

      <Section title="What it becomes inside a booking OS">
        <ul className="list-disc space-y-1.5 pl-5 marker:text-faint">
          <li>
            <strong className="text-fg">Import, not data entry.</strong> Forward an offer or drop a booking spreadsheet,
            get pipeline cards with holds and expiry already set. Onboarding goes from an afternoon to a minute.
          </li>
          <li>
            <strong className="text-fg">Versioned deal records.</strong> Each extracted deal stored in Postgres with a
            full, append-only history: who changed the fee, when, and from which email. A person approves before a
            term becomes the deal.
          </li>
          <li>
            <strong className="text-fg">Discovery from EPKs and roster pages.</strong> The same engine turns press kits
            and agency pages into structured artist profiles, then recommends support acts by sound, budget and
            routing.
          </li>
          <li>
            <strong className="text-fg">Fee intelligence, with consent.</strong> Structured offers become the only real
            dataset of fees by artist, city and capacity in the scene. Benchmarks for promoters, leverage for
            agents.
          </li>
        </ul>
      </Section>

      <Section title="Who built it">
        <p>
          Marius Cezar Sirbu. AI engineer: I spent the last 1.5 years shipping a production LLM platform that turns
          legal and banking documents into validated, auditable records, with human review stages, evals in CI and
          a versioned Postgres data model. Same problem, different industry. Conservatory-trained drummer, deep in
          hypnotic techno and minimal. I&apos;d like to build the tools the scene runs on.
        </p>
        <p className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[13px]">
          <a href={CV_URL} className="text-acid hover:brightness-110">
            CV →
          </a>
          <a href={REPO_URL} className="text-acid hover:brightness-110">
            Code →
          </a>
          <a href={SITE_URL} className="text-acid hover:brightness-110">
            Portfolio →
          </a>
        </p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-acid">{title}</h2>
      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-muted">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-3 py-3">
      <div className="text-xl font-semibold text-fg">{value}</div>
      <div className="mt-1 text-[11px] leading-snug text-faint">{label}</div>
    </div>
  );
}

"use client";

import { parsePartialJson } from "ai";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { FIELD_KEYS, type DealMemo, type FieldKey } from "@/lib/schema";
import { GROUPS, LABELS, formatValue } from "@/lib/fields";
import { findMissing } from "@/lib/missing";
import { verifyQuote, type QuoteStatus } from "@/lib/verify";
import { buildReplyBody } from "@/lib/reply-payload";
import { normaliseMemo } from "@/lib/normalise";
import { SAMPLE_EMAILS } from "@/data/sample-emails";
import precomputed from "@/data/samples.json";

type PartialMemo = Partial<Record<FieldKey, { value?: unknown; quote?: string | null }>> & {
  language?: string;
  watchOuts?: ({ issue?: string; quote?: string | null } | undefined)[];
};
type Status = "idle" | "reading" | "done" | "error";
type ErrorKind = "busy" | "too_long" | "too_short" | "failed";

const MAX = 8000;
const ERRORS: Record<ErrorKind, string> = {
  busy: "The free model is at its limit right now. The samples below still work instantly.",
  too_long: "That's over 8,000 characters. Paste just the offer part of the thread.",
  too_short: "Paste a full offer: a few lines at least.",
  failed: "Something went wrong reading that one. Try again, or try a sample.",
};
const PRE = precomputed as unknown as { id: string; memo: DealMemo; reply: string }[];

const now = () => performance.now();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const hasValue = (v: unknown) => v !== null && v !== undefined && v !== "";

export default function OfferReader() {
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("");
  const [memo, setMemo] = useState<PartialMemo | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<ErrorKind | null>(null);
  const [ms, setMs] = useState<number | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [open, setOpen] = useState<FieldKey | null>(null);
  const [reply, setReply] = useState<{ state: "idle" | "loading" | "done" | "error"; text?: string; error?: ErrorKind }>({ state: "idle" });
  const [copied, setCopied] = useState(false);
  const [sampleId, setSampleId] = useState<string | null>(null);
  const runId = useRef(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  const done = status === "done";
  const statuses = useMemo(() => {
    const out: Partial<Record<FieldKey, QuoteStatus>> = {};
    if (!memo || !done) return out;
    for (const k of FIELD_KEYS) if (hasValue(memo[k]?.value)) out[k] = verifyQuote(memo[k]?.quote, source);
    return out;
  }, [memo, done, source]);
  const missing = useMemo(() => (memo && done ? findMissing(memo) : []), [memo, done]);
  const found = Object.keys(statuses).length;
  const untraced = Object.values(statuses).filter((s) => s === "unverified").length;

  function reset(keepEmail = true) {
    runId.current++;
    setMemo(null);
    setStatus("idle");
    setError(null);
    setMs(null);
    setModelUsed(null);
    setOpen(null);
    setReply({ state: "idle" });
    setCopied(false);
    if (!keepEmail) {
      setEmail("");
      setSampleId(null);
    }
  }

  function scrollToResults() {
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function read(text = email) {
    const trimmed = text.trim();
    if (trimmed.length < 40) return fail("too_short");
    if (trimmed.length > MAX) return fail("too_long");
    reset();
    const id = runId.current;
    setSource(trimmed);
    setStatus("reading");
    scrollToResults();
    const t0 = now();
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: ErrorKind };
        return fail(body.error && body.error in ERRORS ? body.error : res.status === 429 ? "busy" : "failed");
      }
      setModelUsed(res.headers.get("X-Model"));
      const today = res.headers.get("X-Today") ?? new Date().toISOString().slice(0, 10);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let acc = "";
      while (true) {
        const { value, done: end } = await reader.read();
        if (end) break;
        if (id !== runId.current) return reader.cancel();
        acc += value;
        const { value: partial } = await parsePartialJson(acc);
        if (partial && typeof partial === "object") setMemo(partial as PartialMemo);
      }
      const { value: final, state } = await parsePartialJson(acc);
      if (id !== runId.current) return;
      if (!final || state === "failed-parse") return fail("failed");
      setMemo(normaliseMemo(final as PartialMemo, today));
      setMs(now() - t0);
      setStatus("done");
    } catch {
      if (id === runId.current) fail("failed");
    }
  }

  function fail(kind: ErrorKind) {
    setStatus("error");
    setError(kind);
  }

  async function runSample(id: string) {
    const sample = SAMPLE_EMAILS.find((s) => s.id === id)!;
    setEmail(sample.email);
    setSampleId(id);
    const pre = PRE.find((p) => p.id === id);
    if (!pre) return read(sample.email);
    reset();
    const run = runId.current;
    setSource(sample.email);
    setStatus("reading");
    scrollToResults();
    // Pre-computed result, replayed field by field so it reads like the live version.
    const partial: PartialMemo = { language: pre.memo.language };
    for (const k of FIELD_KEYS) {
      await sleep(hasValue(pre.memo[k]?.value) ? 55 : 8);
      if (run !== runId.current) return;
      partial[k] = pre.memo[k] as PartialMemo[FieldKey];
      setMemo({ ...partial });
    }
    partial.watchOuts = pre.memo.watchOuts;
    setMemo({ ...partial });
    setMs(null);
    setStatus("done");
  }

  async function draftReply() {
    if (!memo) return;
    const pre = sampleId ? PRE.find((p) => p.id === sampleId) : undefined;
    if (pre && source === SAMPLE_EMAILS.find((s) => s.id === sampleId)?.email) {
      setReply({ state: "loading" });
      await sleep(500);
      return setReply({ state: "done", text: pre.reply });
    }
    setReply({ state: "loading" });
    try {
      const res = await fetch("/api/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildReplyBody(memo, missing, source)),
      });
      const body = (await res.json().catch(() => ({}))) as { reply?: string; error?: ErrorKind };
      if (!res.ok || !body.reply) return setReply({ state: "error", error: body.error === "busy" ? "busy" : "failed" });
      setReply({ state: "done", text: body.reply });
    } catch {
      setReply({ state: "error", error: "failed" });
    }
  }

  async function copy() {
    if (!reply.text) return;
    await navigator.clipboard.writeText(reply.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const watchOuts = (memo?.watchOuts ?? []).filter((w): w is { issue: string; quote?: string | null } => !!w?.issue);
  const keyMissing = missing.filter((m) => m.level === "key");
  const niceMissing = missing.filter((m) => m.level === "nice");

  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-16 pt-6 sm:pt-10">
      <header className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        <span className="text-fg">Offer Reader</span>
        <Link href="/how" className="hover:text-fg">
          How it works →
        </Link>
      </header>

      <section className="mt-12 sm:mt-16">
        <h1 className="text-[34px] font-semibold leading-[1.05] tracking-tight sm:text-5xl">
          Paste a booking offer.
          <br />
          <span className="text-muted">Get the deal.</span>
        </h1>
        <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">
          Any language, any mess. You get a clean deal memo, the sentence behind every term, what the offer
          forgot to mention, and the reply to send back.
        </p>
      </section>

      <section className="mt-8">
        <div className="rounded-xl border border-line bg-panel focus-within:border-faint">
          <textarea
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setSampleId(null);
            }}
            rows={8}
            maxLength={MAX + 500}
            placeholder={"Hi, we'd love to book … for Saturday 13 March at …\nFee: €2,500 + flights, hotel, ground …"}
            className="block w-full resize-y rounded-xl bg-transparent px-4 py-3.5 font-mono text-[13px] leading-relaxed text-fg placeholder:text-faint focus:outline-none"
            aria-label="Booking offer email"
          />
          <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2.5">
            <span className={`font-mono text-[11px] ${email.length > MAX ? "text-miss" : "text-faint"}`}>
              {email.length.toLocaleString("en")} / 8,000
            </span>
            <button
              onClick={() => read()}
              disabled={status === "reading" || email.trim().length === 0}
              className="rounded-lg bg-acid px-4 py-2 text-sm font-semibold text-bg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {status === "reading" ? "Reading…" : "Read offer"}
            </button>
          </div>
        </div>

        <div className="mt-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">No offer to hand? Try one</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {SAMPLE_EMAILS.map((s) => (
              <button
                key={s.id}
                onClick={() => runSample(s.id)}
                disabled={status === "reading"}
                className={`rounded-lg border px-3 py-2.5 text-left transition hover:border-faint disabled:opacity-50 ${
                  sampleId === s.id ? "border-faint bg-panel" : "border-line"
                }`}
              >
                <span className="block text-[13px] font-medium">{s.title}</span>
                <span className="mt-0.5 block text-[12px] text-muted">{s.blurb}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div ref={resultsRef} className="scroll-mt-6">
        {status === "error" && error && (
          <p className="rise mt-8 rounded-lg border border-miss/30 bg-miss/5 px-4 py-3 text-sm text-miss">{ERRORS[error]}</p>
        )}

        {(status === "reading" || status === "done") && (
          <section className="mt-10">
            <div className="flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
              <span className={status === "reading" ? "pulse text-acid" : "text-muted"}>
                {status === "reading" ? "Reading the offer…" : "Deal memo"}
              </span>
              {done && (
                <span className="text-faint normal-case tracking-normal">
                  {found} terms{ms ? ` · ${(ms / 1000).toFixed(1)}s` : ""}
                  {modelUsed && modelUsed !== "gpt-oss-120b" ? ` · ${modelUsed}` : ""}
                  {untraced > 0 ? ` · ${untraced} not traceable` : " · all traced to the email"}
                </span>
              )}
            </div>

            <div className="mt-3 space-y-3">
              {GROUPS.map((g) => {
                const rows = g.keys.filter((k) => hasValue(memo?.[k]?.value));
                if (rows.length === 0) return null;
                return (
                  <div key={g.title} className="rise rounded-xl border border-line bg-panel">
                    <h3 className="px-4 pt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">{g.title}</h3>
                    <ul className="px-1 pb-1.5 pt-1">
                      {rows.map((k) => (
                        <Row
                          key={k}
                          k={k}
                          memo={memo!}
                          status={statuses[k]}
                          open={open === k}
                          onToggle={() => setOpen(open === k ? null : k)}
                        />
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            {done && <p className="mt-2 text-[12px] text-faint">Tap any term to see the sentence it came from.</p>}
          </section>
        )}

        {done && (
          <>
            {watchOuts.length > 0 && (
              <section className="rise mt-8">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-warn">Watch out</h2>
                <ul className="mt-3 space-y-2">
                  {watchOuts.map((w, i) => (
                    <li key={i} className="rounded-xl border border-warn/25 bg-warn/[0.04] px-4 py-3">
                      <p className="text-[14px] leading-snug">{w.issue}</p>
                      {w.quote && <Quote text={w.quote} status={verifyQuote(w.quote, source)} />}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rise mt-8">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.16em] text-miss">
                What&apos;s missing {missing.length > 0 && <span className="text-faint">· {missing.length}</span>}
              </h2>
              {missing.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Nothing a booker would usually chase. Rare.</p>
              ) : (
                <>
                  {keyMissing.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {keyMissing.map((m) => (
                        <li key={m.key} className="rounded-full border border-miss/35 px-3 py-1 text-[13px] text-fg">
                          {m.label}
                        </li>
                      ))}
                    </ul>
                  )}
                  {niceMissing.length > 0 && (
                    <p className="mt-3 text-[13px] text-muted">
                      Also not mentioned: {niceMissing.map((m) => m.label.toLowerCase()).join(", ")}.
                    </p>
                  )}
                </>
              )}
            </section>

            <section className="rise mt-8">
              {reply.state === "idle" && (
                <button
                  onClick={draftReply}
                  className="w-full rounded-xl border border-acid/40 px-4 py-3 text-sm font-semibold text-acid transition hover:bg-acid/5"
                >
                  Draft the reply to the promoter →
                </button>
              )}
              {reply.state === "loading" && <p className="pulse font-mono text-[12px] text-acid">Writing the reply…</p>}
              {reply.state === "error" && (
                <p className="text-sm text-miss">
                  {ERRORS[reply.error ?? "failed"]}{" "}
                  <button onClick={draftReply} className="underline">
                    Retry
                  </button>
                </p>
              )}
              {reply.state === "done" && (
                <div className="rounded-xl border border-line bg-panel">
                  <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
                      Reply · {(memo?.language ?? "en").toUpperCase()}
                    </span>
                    <button onClick={copy} className="font-mono text-[11px] text-acid hover:brightness-110">
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="whitespace-pre-wrap px-4 py-3.5 text-[14px] leading-relaxed">{reply.text}</p>
                </div>
              )}
            </section>

            <button onClick={() => reset(false)} className="mt-8 font-mono text-[12px] text-muted hover:text-fg">
              ← Read another offer
            </button>
          </>
        )}
      </div>

      <footer className="mt-20 border-t border-line pt-5 text-[12px] leading-relaxed text-faint">
        <p>
          A concept for Bridgent by{" "}
          <a href="https://cezarsirbu.dev" className="text-muted hover:text-fg">
            Marius Cezar Sirbu
          </a>
          . Not affiliated with Bridgent.
        </p>
        <p className="mt-1">
          This app stores nothing you paste. Offers are read by gpt-oss-120b on Groq (gpt-oss-20b when it&apos;s busy).{" "}
          <Link href="/how" className="text-muted hover:text-fg">
            How it works
          </Link>
        </p>
      </footer>
    </main>
  );
}

function Row({
  k,
  memo,
  status,
  open,
  onToggle,
}: {
  k: FieldKey;
  memo: PartialMemo;
  status?: QuoteStatus;
  open: boolean;
  onToggle: () => void;
}) {
  const f = memo[k]!;
  const text = formatValue(k, f.value, memo.currency?.value);
  const untraced = status === "unverified";
  return (
    <li className="rise">
      <button
        onClick={onToggle}
        className="grid w-full grid-cols-[104px_1fr] gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-white/[0.03]"
        aria-expanded={open}
      >
        <span className="pt-px font-mono text-[11px] uppercase tracking-wider text-muted">{LABELS[k]}</span>
        <span className="flex items-start justify-between gap-2">
          <span
            className={`text-[14px] leading-snug ${untraced ? "text-muted underline decoration-warn decoration-dotted underline-offset-4" : ""}`}
          >
            {text}
          </span>
          {status && (
            <span
              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${untraced ? "bg-warn" : "bg-acid/70"}`}
              title={untraced ? "Not found in the email" : "Traced to the email"}
            />
          )}
        </span>
      </button>
      {open && (
        <div className="px-3 pb-2.5 sm:pl-[128px]">
          {f.quote ? (
            <Quote text={f.quote} status={status} />
          ) : (
            <p className="mt-1 text-[12px] text-warn">No source sentence given: treat this one as a guess.</p>
          )}
        </div>
      )}
    </li>
  );
}

function Quote({ text, status }: { text: string; status?: QuoteStatus }) {
  const label =
    status === "exact" ? "Found in the email" : status === "approx" ? "Close match in the email" : "Not found in the email: check this";
  return (
    <figure className="mt-2">
      <blockquote className="border-l-2 border-faint pl-3 font-mono text-[12px] leading-relaxed text-muted">“{text}”</blockquote>
      {status && (
        <figcaption className={`mt-1 pl-3 text-[11px] ${status === "unverified" ? "text-warn" : "text-faint"}`}>{label}</figcaption>
      )}
    </figure>
  );
}

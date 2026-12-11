# Offer Reader

Paste a booking offer for an electronic music artist, in any language. Get a clean deal memo, the sentence
behind every term, what the offer forgot to mention, and the reply to send back.

A concept built for Bridgent by Marius Cezar Sirbu. Not affiliated with Bridgent.

## How it works

1. **Extract**: one call to `gpt-oss-120b` on Groq with a strict JSON schema (`lib/schema.ts`). 30 fields,
   each with a value and a verbatim quote, streamed to the page.
2. **Verify**: every quote is checked against the pasted text in code (`lib/verify.ts`). Terms without a real
   source are flagged, never shown as fact.
3. **Missing**: a deterministic, context-aware checklist (`lib/missing.ts`). An all-in fee doesn't need a hotel line.
4. **Reply**: on request, a second call drafts the reply in the offer's language, restating only verified terms.

Nothing is stored or logged. No database.

## Run it

```bash
pnpm install
echo "GROQ_API_KEY=your_key" > .env.local   # free at console.groq.com
pnpm dev
```

| Command | What it does |
|---|---|
| `pnpm test` | unit tests for quote verification and the missing-terms checklist |
| `pnpm eval` | runs the 25-offer synthetic test set (`data/testset.ts`), writes `data/eval-results.json` |
| `pnpm precompute` | runs the 3 sample offers once so the sample buttons are instant and free |

All artists, venues, agencies and people in the samples and test set are fictional.

/**
 * Runs the 3 sample offers once and saves memo + reply, so sample buttons on the site
 * are instant and cost nothing.   pnpm precompute
 */
import { writeFileSync } from "node:fs";
import { generateText } from "ai";
import { SAMPLE_EMAILS } from "../data/sample-emails";
import { extractMemo } from "../lib/extract";
import { findMissing } from "../lib/missing";
import { replySystem } from "../lib/prompt";
import { model } from "../lib/model";
import { buildReplyPayload } from "../lib/reply-payload";

const TODAY = new Date().toISOString().slice(0, 10);

async function main() {
  if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY missing (put it in .env.local)");
  const out = [];
  for (const s of SAMPLE_EMAILS) {
    const { memo, ms } = await extractMemo(s.email, TODAY);
    const payload = buildReplyPayload(memo, findMissing(memo), s.email);
    const { text } = await generateText({
      model,
      providerOptions: { groq: { reasoningEffort: "low" } },
      system: replySystem(),
      prompt: payload.prompt,
      maxOutputTokens: 1200,
      temperature: 0.3,
    });
    out.push({ ...s, memo, reply: text.trim() });
    console.log(`${s.id}: ${ms}ms, ${memo.watchOuts.length} watch-outs`);
    await new Promise((r) => setTimeout(r, 2000));
  }
  writeFileSync(new URL("../data/samples.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

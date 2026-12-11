import { generateText, Output } from "ai";
import { groq } from "@ai-sdk/groq";
import { dealMemoSchema, type DealMemo } from "./schema";
import { extractionSystem, MODEL_ID } from "./prompt";
import { providerOptions } from "./model";
import { normaliseMemo } from "./normalise";

/** Non-streaming extraction, used by the eval and precompute scripts. Same prompt, schema and clean-up as the live route. */
export async function extractMemo(email: string, today: string, modelId = MODEL_ID) {
  const t0 = performance.now();
  const result = await generateText({
    model: groq(modelId),
    providerOptions,
    output: Output.object({ schema: dealMemoSchema }),
    system: extractionSystem(today),
    prompt: `Booking email:\n"""\n${email}\n"""`,
    maxOutputTokens: 4000,
    temperature: 0,
    maxRetries: 0, // the eval script handles rate limits itself, so latency isn't inflated by hidden retries
  });
  return {
    memo: normaliseMemo(result.output as DealMemo, today),
    ms: Math.round(performance.now() - t0),
    inputTokens: result.usage.inputTokens ?? 0,
    outputTokens: result.usage.outputTokens ?? 0,
  };
}

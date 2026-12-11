import { generateText } from "ai";
import { replySystem } from "@/lib/prompt";
import { isRateLimit, MODEL_CHAIN } from "@/lib/model";
import { replyPrompt, type ReplyBody } from "@/lib/reply-payload";

export const maxDuration = 30;

// Receives only the structured memo, never the original email. Nothing is stored.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Partial<ReplyBody> | null;
  if (!body || typeof body !== "object") return Response.json({ error: "bad_request" }, { status: 400 });
  if (!process.env.GROQ_API_KEY) return Response.json({ error: "busy" }, { status: 503 });

  let lastStatus = 502;
  for (const { model } of MODEL_CHAIN) {
    try {
      const { text } = await generateText({
        model,
        providerOptions: { groq: { reasoningEffort: "low" } },
        system: replySystem(),
        prompt: replyPrompt(body),
        maxOutputTokens: 1200,
        temperature: 0.3,
        maxRetries: 0,
      });
      return Response.json({ reply: text.trim() });
    } catch (err) {
      lastStatus = isRateLimit(err) ? 429 : 502;
    }
  }
  return Response.json({ error: lastStatus === 429 ? "busy" : "failed" }, { status: lastStatus });
}

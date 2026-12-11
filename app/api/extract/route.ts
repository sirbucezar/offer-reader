import { Output, streamText, type TextStreamPart, type ToolSet } from "ai";
import { dealMemoSchema } from "@/lib/schema";
import { extractionSystem, MAX_INPUT_CHARS } from "@/lib/prompt";
import { isRateLimit, MODEL_CHAIN, providerOptions } from "@/lib/model";

export const maxDuration = 60;

type Part = TextStreamPart<ToolSet>;

// Nothing in this route stores or logs what people paste.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (email.length < 40) return Response.json({ error: "too_short" }, { status: 400 });
  if (email.length > MAX_INPUT_CHARS) return Response.json({ error: "too_long" }, { status: 413 });
  if (!process.env.GROQ_API_KEY) return Response.json({ error: "busy" }, { status: 503 });

  const today = new Date().toISOString().slice(0, 10);
  let lastStatus = 502;

  for (const { id, model } of MODEL_CHAIN) {
    const result = streamText({
      model,
      providerOptions,
      output: Output.object({ schema: dealMemoSchema }),
      system: extractionSystem(today),
      prompt: `Booking email:\n"""\n${email}\n"""`,
      maxOutputTokens: 4000,
      temperature: 0,
      maxRetries: 0,
    });

    // Peek until the first JSON text arrives. A rate limit before that moves on to the next model
    // instead of handing the browser a stream that silently dies.
    const it = result.stream[Symbol.asyncIterator]() as AsyncIterator<Part>;
    const buffered: string[] = [];
    let failed = false;
    while (true) {
      const { value: part, done } = await it.next();
      if (done) break;
      if (part.type === "error") {
        lastStatus = isRateLimit(part.error) ? 429 : 502;
        failed = true;
        break;
      }
      if (part.type === "text-delta") {
        buffered.push(part.text);
        break;
      }
    }
    if (failed) continue;

    const stream = new ReadableStream<string>({
      start(controller) {
        for (const t of buffered) controller.enqueue(t);
      },
      async pull(controller) {
        const { value: part, done } = await it.next();
        if (done) return controller.close();
        if (part.type === "text-delta") controller.enqueue(part.text);
        if (part.type === "error") controller.error(new Error("stream_failed"));
      },
      cancel() {
        it.return?.();
      },
    });

    return new Response(stream.pipeThrough(new TextEncoderStream()), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Model": id.replace(/^.*\//, ""),
        "X-Today": today,
      },
    });
  }

  return Response.json({ error: lastStatus === 429 ? "busy" : "failed" }, { status: lastStatus });
}

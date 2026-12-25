import { generateText } from "ai";
import { NextResponse } from "next/server";
import { assistConfigured, assistModel, assistModelId, assistProvider, logAssistError } from "@/lib/assist/model";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const provider = assistProvider();
  const model = assistModelId(false);
  if (provider === "mock") {
    return NextResponse.json({ provider, model, ok: false, error: "AI_PROVIDER=mock uses the scripted demo." });
  }
  if (!assistConfigured()) {
    return NextResponse.json({ provider, model, ok: false, error: "Truzo Assist is offline. The Gemini API key is missing." });
  }
  try {
    const result = await generateText({
      model: assistModel(false),
      prompt: "Reply with OK",
      maxRetries: 0,
    });
    const reply = result.text.trim();
    return NextResponse.json({ provider, model, ok: reply.length > 0, ...(reply.length ? {} : { error: "Gemini returned an empty reply." }) });
  } catch (error) {
    const failure = logAssistError(error, "health");
    return NextResponse.json({ provider, model, ok: false, error: failure.message });
  }
}

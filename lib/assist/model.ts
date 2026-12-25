import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";

export function assistProvider() {
  return (process.env.AI_PROVIDER || "google").trim().toLowerCase();
}

export function assistModelId(smart = false) {
  const fast = process.env.AI_MODEL_FAST?.trim() || "gemini-3.8-flash";
  const pro = process.env.AI_MODEL_SMART?.trim() || "gemini-3.1-pro-preview";
  return smart ? pro : fast;
}

export function assistConfigured() {
  const provider = assistProvider();
  if (provider === "mock") return false;
  if (provider === "anthropic") return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY?.trim());
  return Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim());
}

export function assistOffline() {
  return assistProvider() !== "mock" && !assistConfigured();
}

export function wantsSmartModel(text: string) {
  return /\b(compare|comparison|versus|vs\.?|side[- ]by[- ]side|eligib(?:le|ility))\b/i.test(text);
}

export function assistModel(smart = false) {
  const provider = assistProvider();
  const id = assistModelId(smart);
  if (provider === "anthropic") {
    const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    return anthropic(id);
  }
  if (provider === "openai") {
    const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
    return openai(id);
  }
  const google = createGoogleGenerativeAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY });
  return google(id);
}

export type AssistFailure = { status: number | null; code: "invalid_key" | "wrong_model" | "quota" | "unavailable"; message: string };

function statusOf(error: unknown): number | null {
  const seen = new Set<unknown>();
  let current: unknown = error;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    const record = current as { statusCode?: unknown; status?: unknown; cause?: unknown; lastError?: unknown };
    if (typeof record.statusCode === "number") return record.statusCode;
    if (typeof record.status === "number") return record.status;
    current = record.cause ?? record.lastError;
  }
  const text = error instanceof Error ? error.message : String(error ?? "");
  const match = text.match(/\b(401|403|404|429)\b/);
  return match ? Number(match[1]) : null;
}

export function classifyAssistError(error: unknown): AssistFailure {
  const status = statusOf(error);
  const text = error instanceof Error ? error.message : String(error ?? "");
  if (status === 401 || status === 403 || /API key not valid|API_KEY_INVALID|PERMISSION_DENIED|invalid api key/i.test(text)) {
    return { status: status ?? 401, code: "invalid_key", message: "Truzo Assist couldn't sign in to Gemini. The API key looks invalid." };
  }
  if (status === 404 || /not found|is not found for API version/i.test(text)) {
    return { status: 404, code: "wrong_model", message: "Truzo Assist couldn't find the configured Gemini model." };
  }
  if (status === 429 || /quota|resource.?exhausted|rate limit/i.test(text)) {
    return { status: 429, code: "quota", message: "Truzo Assist has reached its Gemini usage limit. Please try again in a little while." };
  }
  return { status, code: "unavailable", message: "Truzo Assist couldn't reach Gemini just now. Please try again." };
}

export function logAssistError(error: unknown, where: string) {
  const failure = classifyAssistError(error);
  const model = assistModelId(false);
  if (failure.code === "invalid_key") {
    console.error(`[Truzo Assist] ${where}: Gemini rejected the API key (${failure.status}). Check GOOGLE_GENERATIVE_AI_API_KEY.`);
  } else if (failure.code === "wrong_model") {
    console.error(`[Truzo Assist] ${where}: Gemini model id was not found (${failure.status}). Check AI_MODEL_FAST and AI_MODEL_SMART. Current fast model: ${model}.`);
  } else if (failure.code === "quota") {
    console.error(`[Truzo Assist] ${where}: Gemini quota exceeded (${failure.status}).`);
  } else {
    console.error(`[Truzo Assist] ${where}: Gemini request failed${failure.status ? ` (${failure.status})` : ""}.`);
  }
  return failure;
}

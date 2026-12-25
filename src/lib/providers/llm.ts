import type { Character, LanguageCode, VisualStyle } from "@/types/studio";
import { GEMINI_SAFETY_SETTINGS } from "../safety";

export class NeedsConfigurationError extends Error {
  envVars: string[];
  provider: string;
  constructor(provider: string, envVars: string[], message?: string) {
    super(
      message ||
        `${provider} needs configuration. Set ${envVars.join(" and ")} in .env.local.`
    );
    this.name = "NeedsConfigurationError";
    this.provider = provider;
    this.envVars = envVars;
  }
}

export interface GeneratedStoryResult {
  summary: string;
  rawText: string;
  scenes: Array<{
    title: string;
    description: string;
    background: string;
    cameraDirection: string;
    sfxSuggestion: string;
    durationSec: number;
    expression: string;
    dialogues: Array<{ speaker: string; text: string; emotion?: string }>;
  }>;
  model: string;
  provider: string;
}

export async function generateStoryWithLLM(params: {
  title: string;
  audience: string;
  durationSec: number;
  language: LanguageCode;
  genre: string;
  moral: string;
  visualStyle: VisualStyle;
  characters: Character[];
  userNotes?: string;
}): Promise<GeneratedStoryResult> {
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;
  if (!apiKey || !model) {
    throw new NeedsConfigurationError(
      "LLM Story Generator (Gemini)",
      ["LLM_API_KEY", "LLM_MODEL"],
      "Story AI needs configuration. Add LLM_API_KEY and LLM_MODEL to .env.local, or use Smart Script Splitter (₹0 local mode) with your own script."
    );
  }

  const charSummary = params.characters.length
    ? params.characters
        .map((c) => `${c.name} (${c.characterType}): ${c.description}. Personality: ${c.personality}`)
        .join("\n")
    : "No saved characters selected — use NARRATOR or appropriate roles.";

  const langLabel =
    params.language === "telugu"
      ? "Telugu (Telugu Unicode script)"
      : params.language === "english_telugu"
        ? "English + Telugu mix (code-switched naturally)"
        : "English";

  const systemPrompt = `You are a professional YouTube film scriptwriter and director for Pixel Paradise AI Studio.
Return ONLY valid JSON matching this schema:
{
  "summary": "string",
  "scenes": [
    {
      "title": "Scene 1 — ...",
      "description": "vivid visual scene description",
      "background": "environment description",
      "cameraDirection": "camera movement",
      "sfxSuggestion": "ambient/sfx suggestion",
      "durationSec": 6,
      "expression": "friendly|excited|calm|curious|gentle",
      "dialogues": [{ "speaker": "CHARACTER_NAME_OR_NARRATOR", "text": "line", "emotion": "happy" }]
    }
  ]
}
Target style: ${params.visualStyle}. Language: ${langLabel}. Duration ~${params.durationSec}s. Genre: ${params.genre}. Audience: ${params.audience}. Moral: ${params.moral || "none"}.
Characters:\n${charSummary}
${params.userNotes ? `Extra notes/draft from user:\n${params.userNotes}` : ""}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: `Write a complete script titled "${params.title}".` }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      safetySettings: GEMINI_SAFETY_SETTINGS,
      generationConfig: { responseMimeType: "application/json", temperature: 0.7 },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`LLM provider returned HTTP ${res.status}: ${errText.slice(0, 240)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("LLM provider returned an empty response.");

  const parsed = JSON.parse(text) as { summary?: string; scenes?: GeneratedStoryResult["scenes"] };
  if (!Array.isArray(parsed.scenes) || !parsed.scenes.length) {
    throw new Error("LLM response did not contain a valid scenes array.");
  }

  const rawText = parsed.scenes
    .map((s) => s.dialogues.map((d) => `${d.speaker}: ${d.text}`).join("\n"))
    .join("\n\n");

  return {
    summary: parsed.summary || "",
    rawText,
    scenes: parsed.scenes,
    model,
    provider: process.env.LLM_PROVIDER || "gemini",
  };
}

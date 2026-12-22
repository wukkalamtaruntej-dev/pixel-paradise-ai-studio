import type { VoiceType } from "@/types/studio";
import { resolveGoogleVoice } from "@/lib/voices";
import { NeedsConfigurationError } from "./llm";

export interface TtsResult {
  buffer: Buffer;
  mimeType: string;
  languageCode: string;
  voiceName: string;
  provider: string;
}

export async function synthesizeSpeech(params: {
  text: string;
  voiceType: VoiceType;
  speed: number;
}): Promise<TtsResult> {
  const apiKey = process.env.TTS_API_KEY;
  if (!apiKey) {
    throw new NeedsConfigurationError(
      "AI Voice Studio (Google Cloud TTS)",
      ["TTS_API_KEY"],
      "Voice generation API needs configuration. Set TTS_API_KEY in .env.local (or use free live browser SpeechSynthesis preview)."
    );
  }

  const { languageCode, voiceName } = resolveGoogleVoice(params.voiceType, params.text);
  const res = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        input: { text: params.text },
        voice: { languageCode, name: voiceName },
        audioConfig: {
          audioEncoding: "MP3",
          speakingRate: Math.max(0.5, Math.min(2.0, params.speed || 1.0)),
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`TTS provider returned HTTP ${res.status}: ${errText.slice(0, 240)}`);
  }
  const data = await res.json();
  if (!data.audioContent) throw new Error("TTS provider returned empty audio.");

  return {
    buffer: Buffer.from(data.audioContent, "base64"),
    mimeType: "audio/mpeg",
    languageCode,
    voiceName,
    provider: process.env.TTS_PROVIDER || "google",
  };
}

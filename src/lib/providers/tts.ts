import type { VoiceType } from "@/types/studio";
import { resolveGoogleVoice } from "@/lib/voices";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export interface TtsResult {
  buffer: Buffer;
  mimeType: string;
  languageCode: string;
  voiceName: string;
  provider: string;
  notice?: string;
}

const TELUGU_RE = /[\u0C00-\u0C7F]/;

function resolveEdgeVoice(voiceType: VoiceType, text: string): { languageCode: string; voiceName: string } {
  if (TELUGU_RE.test(text)) {
    const useFemale = voiceType === "soft_gentle" || voiceType === "cute_child";
    return {
      languageCode: "te-IN",
      voiceName: useFemale ? "te-IN-ShrutiNeural" : "te-IN-MohanNeural",
    };
  }
  switch (voiceType) {
    case "cute_child":
      return { languageCode: "en-US", voiceName: "en-US-AnaNeural" };
    case "funny_energetic":
      return { languageCode: "en-IN", voiceName: "en-IN-PrabhatNeural" };
    case "deep_funny":
      return { languageCode: "en-US", voiceName: "en-US-GuyNeural" };
    case "soft_gentle":
      return { languageCode: "en-US", voiceName: "en-US-AriaNeural" };
    case "friendly_narrator":
    default:
      return { languageCode: "en-IN", voiceName: "en-IN-NeerjaNeural" };
  }
}

async function synthesizeWithEdgeTts(params: {
  text: string;
  voiceType: VoiceType;
  speed: number;
}): Promise<TtsResult> {
  const { languageCode, voiceName } = resolveEdgeVoice(params.voiceType, params.text);
  const clampedSpeed = Math.max(0.6, Math.min(1.6, params.speed || 1.0));
  const ratePct = Math.round((clampedSpeed - 1.0) * 100);
  const rateStr = `${ratePct >= 0 ? "+" : ""}${ratePct}%`;

  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(params.text, { rate: rateStr });
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Free Edge TTS timed out — try again.")), 20000);
      audioStream.on("data", (chunk: Buffer) => chunks.push(chunk));
      audioStream.on("end", () => {
        clearTimeout(timer);
        resolve();
      });
      audioStream.on("error", (err: Error) => {
        clearTimeout(timer);
        reject(err);
      });
    });
    const buffer = Buffer.concat(chunks);
    if (!buffer.length) throw new Error("Free Edge TTS returned empty audio.");
    return {
      buffer,
      mimeType: "audio/mpeg",
      languageCode,
      voiceName,
      provider: "edge-tts-free",
      notice: "Generated via free Edge TTS (₹0, no API key). For guaranteed commercial SLA, add TTS_API_KEY (Google Cloud TTS).",
    };
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

export async function synthesizeSpeech(params: {
  text: string;
  voiceType: VoiceType;
  speed: number;
}): Promise<TtsResult> {
  const apiKey = process.env.TTS_API_KEY;
  if (!apiKey) {
    // Free ₹0 fallback: natural English + Telugu MP3 voices via Edge TTS (no API key or credit card needed)
    return synthesizeWithEdgeTts(params);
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

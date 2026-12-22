import type { VoiceType } from "@/types/studio";

export interface VoicePreset {
  type: VoiceType;
  label: string;
  description: string;
  googleEnVoice: string;
  googleTeVoice: string;
  sampleEn: string;
  sampleTe: string;
}

export const VOICE_PRESETS: VoicePreset[] = [
  {
    type: "cute_child",
    label: "Cute Children's Cartoon",
    description: "Bright, cheerful youthful tone (note: Google Chirp 3 HD voices are adult base voices; test before monetizing).",
    googleEnVoice: "en-US-Chirp3-HD-Leda",
    googleTeVoice: "te-IN-Chirp3-HD-Leda",
    sampleEn: "Wow! What a beautiful morning! Let's explore the jungle!",
    sampleTe: "వావ్! ఎంత అందమైన ఉదయం! మనం అడవిని చూడటానికి వెళ్దాం!",
  },
  {
    type: "funny_energetic",
    label: "Funny Energetic",
    description: "Playful, lively pacing ideal for sidekicks and comedic moments.",
    googleEnVoice: "en-US-Chirp3-HD-Puck",
    googleTeVoice: "te-IN-Chirp3-HD-Puck",
    sampleEn: "Hey wait for me! I spotted shiny berries over by the river!",
    sampleTe: "ఆగండి, నన్ను కూడా తీసుకువెళ్లండి! అక్కడ నది దగ్గర పండ్లు ఉన్నాయి!",
  },
  {
    type: "friendly_narrator",
    label: "Friendly Narrator",
    description: "Warm, clear storytelling voice suited for YouTube intros and documentaries.",
    googleEnVoice: "en-US-Chirp3-HD-Charon",
    googleTeVoice: "te-IN-Chirp3-HD-Charon",
    sampleEn: "Far beyond the golden lagoon, a quiet adventure was about to begin.",
    sampleTe: "బంగారు సరస్సు దాటి, ఒక అద్భుతమైన ప్రయాణం ప్రారంభం కాబోతోంది.",
  },
  {
    type: "deep_funny",
    label: "Deep Funny Character",
    description: "Rich low tone for gentle giants, wise elders, or humorous villains.",
    googleEnVoice: "en-US-Chirp3-HD-Fenrir",
    googleTeVoice: "te-IN-Chirp3-HD-Fenrir",
    sampleEn: "Oh ho! Did someone say there is honey near the tall waterfall?",
    sampleTe: "ఓహో! ఆ పెద్ద జలపాతం దగ్గర తేనె ఉందని ఎవరైనా అన్నారా?",
  },
  {
    type: "soft_gentle",
    label: "Soft Gentle Character",
    description: "Calm, kind, expressive voice for heartfelt and comforting scenes.",
    googleEnVoice: "en-US-Chirp3-HD-Aoede",
    googleTeVoice: "te-IN-Chirp3-HD-Aoede",
    sampleEn: "Good morning, Leo! Stay close to the trail and I will guide the way.",
    sampleTe: "శుభోదయం లియో! నా వెంటే రా, నేను దారి చూపిస్తాను.",
  },
];

export function containsTeluguScript(text: string): boolean {
  return /[\u0C00-\u0C7F]/.test(text);
}

export function resolveGoogleVoice(voiceType: VoiceType, text: string): {
  languageCode: "en-US" | "te-IN";
  voiceName: string;
} {
  const preset = VOICE_PRESETS.find((v) => v.type === voiceType) || VOICE_PRESETS[2];
  if (containsTeluguScript(text)) {
    return { languageCode: "te-IN", voiceName: preset.googleTeVoice };
  }
  return { languageCode: "en-US", voiceName: preset.googleEnVoice };
}

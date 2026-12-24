export type LanguageCode = "english" | "telugu" | "english_telugu";
export type AspectRatio = "16:9" | "9:16";
export type VisualStyle =
  | "photorealistic"
  | "3d_cartoon"
  | "3d_blocky"
  | "2d_action"
  | "2d_storybook"
  | "anime_cinematic";

export type CaptionStyle = "word_pop" | "action_hook" | "cinema" | "bold" | "minimal" | "none";

export interface ExportShortsOptions {
  captionStyle?: CaptionStyle;
  hookTitle?: string;
  endCardTop?: string;
  endCardBottom?: string;
  blurFrame?: boolean;
  counterStart?: number;
}

export type VoiceType =
  | "cute_child"
  | "funny_energetic"
  | "friendly_narrator"
  | "deep_funny"
  | "soft_gentle";

export type AudioCategory =
  | "jungle_ambience"
  | "birds_chirping"
  | "footsteps"
  | "funny_sounds"
  | "magical_effects"
  | "happy_music"
  | "sad_music"
  | "suspense_music";

export interface Character {
  id: string;
  name: string;
  characterType: string;
  description: string;
  appearance: string;
  colorsClothes: string;
  personality: string;
  voiceType: VoiceType;
  negativePrompt: string;
  referenceImageUrl?: string;
  createdAt: string;
}

export interface DialogueLine {
  id: string;
  speaker: string;
  characterId?: string;
  text: string;
  emotion?: string;
  audioUrl?: string;
  durationSec?: number;
}

export interface Scene {
  id: string;
  position: number;
  title: string;
  description: string;
  background: string;
  cameraDirection: string;
  sfxSuggestion: string;
  durationSec: number;
  expression: string;
  characterIds: string[];
  imageUrl?: string;
  videoUrl?: string;
  lipsyncVideoUrl?: string;
  musicTrackId?: string;
  musicVolume: number;
  sfxTrackId?: string;
  sfxVolume: number;
  sfxStartSec: number;
  fx?: string;
  grade?: string;
  showCounter?: boolean;
  isEndCard?: boolean;
  dialogues: DialogueLine[];
}

export interface ScriptMeta {
  title: string;
  audience: string;
  durationSec: number;
  genre: string;
  moral: string;
  summary: string;
  rawText: string;
  updatedAt: string;
}

export interface VoiceSetting {
  speaker: string;
  voiceType: VoiceType;
  providerVoiceId?: string;
  speed: number;
  pitch: number;
}

export interface MediaJob {
  id: string;
  projectId: string;
  sceneId: string;
  kind: "video" | "lipsync";
  provider: string;
  providerJobId?: string;
  status: "queued" | "processing" | "completed" | "failed";
  durationSec: number;
  outputUrl?: string;
  errorMessage?: string;
  estimatedCostUsd?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExportJob {
  id: string;
  projectId: string;
  status: "queued" | "running" | "completed" | "failed";
  resolution: "720p" | "1080p";
  aspectRatio: AspectRatio;
  includeFades: boolean;
  allowStillFallback: boolean;
  shorts?: ExportShortsOptions;
  progress: number;
  outputUrl?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AudioTrack {
  id: string;
  title: string;
  category: AudioCategory;
  source: string;
  license: string;
  url: string;
  durationSec?: number;
  createdAt: string;
}

export interface ApiUsageEntry {
  id: string;
  projectId?: string;
  capability: "llm" | "image" | "video" | "tts" | "lipsync";
  provider: string;
  model?: string;
  units: number;
  estimatedCostUsd: number;
  status: "success" | "failed" | "needs_configuration";
  note?: string;
  createdAt: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  language: LanguageCode;
  aspectRatio: AspectRatio;
  visualStyle: VisualStyle;
  status: "draft" | "scripted" | "in_production" | "exported";
  characterIds: string[];
  script?: ScriptMeta;
  scenes: Scene[];
  voiceSettings: VoiceSetting[];
  createdAt: string;
  updatedAt: string;
}

export interface StudioDatabase {
  projects: Project[];
  characters: Character[];
  audioTracks: AudioTrack[];
  mediaJobs: MediaJob[];
  exportJobs: ExportJob[];
  apiUsage: ApiUsageEntry[];
}

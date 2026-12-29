export type LanguageCode = "english" | "telugu" | "english_telugu" | "other";
export type AspectRatio = "16:9" | "9:16" | "1:1";
export type CreationMode = "script" | "description" | "reference";
export type AnimationMode = "2d" | "3d_cinematic" | "realistic_explainer";
export type ThreeDDirection =
  | "auto"
  | "stylized_3d"
  | "realistic_3d"
  | "kids_3d"
  | "adventure_3d"
  | "fantasy_3d"
  | "scientific_3d"
  | "preschool_3d";
export type AnimationEngine = "auto" | "2d_scripted" | "generative_ai" | "hybrid";
export type QualityPreset = "standard" | "hd" | "cinema";
export type ReferenceStrength = "low" | "medium" | "high";

export interface ProjectVisualDirection {
  animationMode: "2D" | "3D" | "Realistic";
  style: string;
  directionKey: ThreeDDirection | string;
  domain: string;
  colorPalette: string[];
  lighting: string;
  materialDirection: string;
  atmosphere: string;
  depthAndComposition: string;
  creativeDirection?: string;
}

export interface ProjectEnvironment {
  id: string;
  name: string;
  description: string;
  architectureOrTerrain: string;
  colorsAndMaterials: string;
  weather: string;
  timeOfDay: string;
  lighting: string;
  atmosphere: string;
}

export interface QualityControlCheck {
  key: string;
  label: string;
  status: "pass" | "warning" | "fail";
  detail: string;
}

export interface QualityControlReport {
  checkedAt: string;
  overall: "pass" | "warning" | "fail";
  checks: QualityControlCheck[];
}

export type VisualStyle =
  | "auto"
  | "2d_educational"
  | "2d_explainer"
  | "2d_storytelling"
  | "2d_funny"
  | "2d_flat"
  | "3d_kids"
  | "3d_animal"
  | "stickman"
  | "whiteboard"
  | "infographic"
  | "diagram"
  | "storybook"
  | "cinematic"
  | "custom"
  // legacy compatibility styles
  | "photorealistic"
  | "3d_cartoon"
  | "3d_blocky"
  | "2d_action"
  | "2d_storybook"
  | "anime_cinematic";

export type CaptionStyle =
  | "word_pop"
  | "word_highlight"
  | "action_hook"
  | "bold_outline"
  | "cinema"
  | "bold"
  | "minimal"
  | "none";

export type DiagramType =
  | "tree_cross_section"
  | "roots"
  | "upward_arrows"
  | "thought_bubble"
  | "particles"
  | "comparison"
  | "flowchart"
  | "timeline"
  | "label"
  | "callout";

export interface DiagramInstruction {
  id: string;
  type: DiagramType;
  label: string;
  detail?: string;
  color?: string;
  direction?: "up" | "down" | "left" | "right" | "in" | "out";
}

export type CharacterArchetype =
  | "human_student"
  | "human_scientist"
  | "human_presenter"
  | "human_astronaut"
  | "human_historical"
  | "talking_tree"
  | "animal_lion"
  | "animal_bird"
  | "animal_rabbit"
  | "animal_elephant"
  | "animal_dinosaur"
  | "insect"
  | "robot"
  | "fantasy_creature"
  | "microscopic_organism"
  | "talking_object"
  | "original_fictional"
  | "narrator";

export interface ProjectCharacter {
  id: string;
  name: string;
  narrativeRole?: string;
  species: string;
  ageHint?: string;
  proportions?: string;
  facialStructure?: string;
  eyes?: string;
  hairOrSurface?: string;
  distinguishingFeatures?: string;
  movementDirection?: string;
  consistencyReference?: string;
  archetype: CharacterArchetype;
  description: string;
  appearance: string;
  colors: string;
  clothing: string;
  personality: string;
  voiceType: VoiceType;
  voiceDescription: string;
  referencePrompt: string;
  referenceImageUrl?: string;
  seed?: number;
  isAnthropomorphic?: boolean;
  primaryColor?: string;
  accentColor?: string;
}

export interface ReferenceFollowOptions {
  visualStyle: boolean;
  characterMovement: boolean;
  facialExpressions: boolean;
  cameraAngles: boolean;
  sceneSequence: boolean;
  timing: boolean;
  subtitleStyle: boolean;
  background: boolean;
  originalDialogue: boolean;
  replaceCharacters: boolean;
  createOriginalCharacters: boolean;
  educationalPresentation: boolean;
}

export interface ReferenceVideoInfo {
  id: string;
  fileName: string;
  mimeType: string;
  url: string;
  sizeBytes: number;
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  codec: string;
  hasAudio: boolean;
  keyframes: string[];
  visionAnalysis?: {
    provider: string;
    model: string;
    visualStyle: string;
    cameraBehavior: string;
    pacingNotes: string;
    subtitleStyle: string;
    summary: string;
  };
  visionNote?: string;
  strength: ReferenceStrength;
  follow: ReferenceFollowOptions;
  uploadedAt: string;
}

export type PipelineStageStatus =
  | "pending"
  | "running"
  | "completed"
  | "skipped"
  | "needs_configuration"
  | "failed";

export interface PipelineStage {
  key:
    | "reading_script"
    | "detecting_characters"
    | "detecting_dialogues"
    | "preparing_scenes"
    | "visual_assets"
    | "diagrams"
    | "animating"
    | "speech"
    | "subtitles"
    | "rendering"
    | "combining"
    | "export";
  label: string;
  status: PipelineStageStatus;
  detail?: string;
  provider?: string;
  updatedAt: string;
}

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
  // Enhanced Script-to-Animation fields (optional for full backward compatibility)
  action?: string;
  expressions?: string[];
  gestures?: string[];
  narration?: string;
  subtitleText?: string;
  lighting?: string;
  environmentId?: string;
  shotType?: string;
  continuityNotes?: string;
  transition?: "cut" | "fade" | "slide";
  engine?: "2d_scripted" | "generative_ai" | "hybrid";
  diagramInstructions?: DiagramInstruction[];
  imagePrompt?: string;
  animationPrompt?: string;
  negativePrompt?: string;
  speechPrompt?: string;
  approved?: boolean;
  fx?: string;
  grade?: string;
  showCounter?: boolean;
  isEndCard?: boolean;
  imageUrl?: string;
  videoUrl?: string;
  lipsyncVideoUrl?: string;
  musicTrackId?: string;
  musicVolume: number;
  sfxTrackId?: string;
  sfxVolume: number;
  sfxStartSec: number;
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
  creationMode?: CreationMode;
  animationMode?: AnimationMode;
  threeDDirection?: ThreeDDirection;
  creativeDirection?: string;
  visualDirection?: ProjectVisualDirection;
  environments?: ProjectEnvironment[];
  useExistingCharacters?: boolean;
  sourceCharacterProjectId?: string;
  productionPlanSource?: "llm" | "local_dynamic";
  qcReport?: QualityControlReport;
  engine?: AnimationEngine;
  quality?: QualityPreset;
  captionStyle?: CaptionStyle;
  status: "draft" | "scripted" | "in_production" | "exported";
  characterIds: string[];
  projectCharacters?: ProjectCharacter[];
  referenceVideo?: ReferenceVideoInfo | null;
  pipelineStages?: PipelineStage[];
  script?: ScriptMeta;
  scenes: Scene[];
  voiceSettings: VoiceSetting[];
  ownerUserId?: string;
  ownerEmail?: string;
  ownerName?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerConfig {
  comfyuiUrl?: string;
  syncToken?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface StudioDatabase {
  projects: Project[];
  characters: Character[];
  audioTracks: AudioTrack[];
  mediaJobs: MediaJob[];
  exportJobs: ExportJob[];
  apiUsage: ApiUsageEntry[];
  workerConfig?: WorkerConfig;
}

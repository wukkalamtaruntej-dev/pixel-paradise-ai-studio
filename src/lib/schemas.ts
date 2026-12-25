import { z } from "zod";

export const visualStyleEnum = z.enum([
  "auto",
  "2d_educational",
  "2d_explainer",
  "2d_storytelling",
  "2d_funny",
  "2d_flat",
  "3d_kids",
  "3d_animal",
  "stickman",
  "whiteboard",
  "infographic",
  "diagram",
  "storybook",
  "cinematic",
  "custom",
  "photorealistic",
  "3d_cartoon",
  "3d_blocky",
  "2d_action",
  "2d_storybook",
  "anime_cinematic",
]);

export const aspectRatioEnum = z.enum(["16:9", "9:16", "1:1"]);
export const languageEnum = z.enum(["english", "telugu", "english_telugu", "other"]);
export const captionStyleEnum = z.enum([
  "word_pop",
  "word_highlight",
  "action_hook",
  "bold_outline",
  "cinema",
  "bold",
  "minimal",
  "none",
]);

export const createProjectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1200).optional().default(""),
  language: languageEnum.default("english"),
  aspectRatio: aspectRatioEnum.default("9:16"),
  visualStyle: visualStyleEnum.default("2d_educational"),
  characterIds: z.array(z.string()).optional().default([]),
});

export const animationModeEnum = z.enum(["2d", "3d_cinematic", "realistic_explainer"]);
export const threeDDirectionEnum = z.enum([
  "auto",
  "stylized_3d",
  "realistic_3d",
  "kids_3d",
  "adventure_3d",
  "fantasy_3d",
  "scientific_3d",
  "preschool_3d",
]);

export const createAnimationProjectSchema = z.object({
  mode: z.enum(["script", "description", "reference"]).default("script"),
  input: z.string().trim().min(5, "Please enter a script or description.").max(20000),
  animationMode: animationModeEnum.default("3d_cinematic"),
  threeDDirection: threeDDirectionEnum.default("auto"),
  creativeDirection: z.string().trim().max(500).optional().default(""),
  useExistingCharacters: z.boolean().default(false),
  sourceCharacterProjectId: z.string().optional(),
  visualStyle: visualStyleEnum.default("auto"),
  customStyleNote: z.string().trim().max(300).optional().default(""),
  language: languageEnum.default("english"),
  targetDurationSec: z.number().min(0).max(300).default(0), // 0 = automatic from script
  aspectRatio: aspectRatioEnum.default("9:16"),
  quality: z.enum(["standard", "hd", "cinema"]).default("hd"),
  subtitleStyle: captionStyleEnum.default("bold_outline"),
  engine: z.enum(["auto", "2d_scripted", "generative_ai", "hybrid"]).default("auto"),
  rewriteDialogue: z.boolean().default(false),
  referenceVideoId: z.string().optional(),
  referenceStrength: z.enum(["low", "medium", "high"]).default("medium"),
  referenceFollow: z
    .object({
      visualStyle: z.boolean().default(true),
      characterMovement: z.boolean().default(true),
      facialExpressions: z.boolean().default(true),
      cameraAngles: z.boolean().default(true),
      sceneSequence: z.boolean().default(true),
      timing: z.boolean().default(true),
      subtitleStyle: z.boolean().default(true),
      background: z.boolean().default(false),
      originalDialogue: z.boolean().default(true),
      replaceCharacters: z.boolean().default(false),
      createOriginalCharacters: z.boolean().default(false),
      educationalPresentation: z.boolean().default(true),
    })
    .optional(),
});

export const characterSchema = z.object({
  name: z.string().trim().min(1).max(60),
  characterType: z.string().trim().min(1).max(40).default("animal"),
  description: z.string().trim().max(800).default(""),
  appearance: z.string().trim().max(800).default(""),
  colorsClothes: z.string().trim().max(400).default(""),
  personality: z.string().trim().max(400).default(""),
  voiceType: z
    .enum([
      "cute_child",
      "funny_energetic",
      "friendly_narrator",
      "deep_funny",
      "soft_gentle",
    ])
    .default("cute_child"),
  negativePrompt: z
    .string()
    .trim()
    .max(600)
    .default("distorted face, extra limbs, inconsistent colors, blurry, watermark"),
});

export const storyGenerateSchema = z.object({
  projectId: z.string().min(1),
  mode: z.enum(["ai", "local_split"]).default("local_split"),
  title: z.string().trim().min(2).max(140),
  audience: z.string().trim().max(80).default("General / YouTube"),
  durationSec: z.number().min(15).max(300).default(45),
  language: languageEnum.default("english"),
  genre: z.string().trim().max(60).default("Adventure"),
  moral: z.string().trim().max(240).default(""),
  characterIds: z.array(z.string()).default([]),
  rawScript: z.string().trim().max(20000).default(""),
});

export const sceneUpdateSchema = z.object({
  projectId: z.string().min(1),
  action: z.enum(["replace_all", "add", "delete", "reorder", "update_one", "duplicate", "approve"]),
  sceneId: z.string().optional(),
  direction: z.enum(["left", "right"]).optional(),
  scene: z.any().optional(),
  scenes: z.array(z.any()).optional(),
  script: z.any().optional(),
  projectCharacters: z.array(z.any()).optional(),
});

export const imageGenerateSchema = z.object({
  projectId: z.string().min(1),
  sceneId: z.string().min(1),
  prompt: z.string().trim().min(3).max(2000),
  expression: z.string().trim().max(60).default("neutral"),
  variations: z.number().int().min(1).max(4).default(1),
  characterIds: z.array(z.string()).default([]),
});

export const videoGenerateSchema = z.object({
  projectId: z.string().min(1),
  sceneId: z.string().min(1),
  prompt: z.string().trim().min(3).max(2000),
  durationSec: z.union([z.literal(3), z.literal(5), z.literal(8), z.literal(10)]).default(5),
  useSceneImage: z.boolean().default(true),
});

export const voiceLineSchema = z.object({
  projectId: z.string().min(1),
  sceneId: z.string().min(1),
  dialogueId: z.string().min(1),
  text: z.string().trim().min(1).max(1500),
  speaker: z.string().trim().min(1).max(80),
});

export const voiceSettingSchema = z.object({
  projectId: z.string().min(1),
  speaker: z.string().trim().min(1).max(80),
  voiceType: z.enum([
    "cute_child",
    "funny_energetic",
    "friendly_narrator",
    "deep_funny",
    "soft_gentle",
  ]),
  speed: z.number().min(0.6).max(1.5).default(1.0),
  pitch: z.number().min(-10).max(10).default(0),
});

export const lipsyncSchema = z.object({
  projectId: z.string().min(1),
  sceneId: z.string().min(1),
  dialogueId: z.string().min(1),
});

export const exportSchema = z.object({
  projectId: z.string().min(1),
  resolution: z.enum(["720p", "1080p"]).default("720p"),
  includeFades: z.boolean().default(true),
  allowStillFallback: z.boolean().default(true),
  shorts: z
    .object({
      captionStyle: captionStyleEnum.optional(),
      hookTitle: z.string().trim().max(80).optional(),
      endCardTop: z.string().trim().max(40).optional(),
      endCardBottom: z.string().trim().max(60).optional(),
      blurFrame: z.boolean().optional(),
      counterStart: z.number().int().min(0).max(99999999).optional(),
    })
    .optional(),
});

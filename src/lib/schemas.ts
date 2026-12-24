import { z } from "zod";

export const createProjectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(600).optional().default(""),
  language: z.enum(["english", "telugu", "english_telugu"]).default("english"),
  aspectRatio: z.enum(["16:9", "9:16"]).default("16:9"),
  visualStyle: z
    .enum(["photorealistic", "3d_cartoon", "3d_blocky", "2d_action", "2d_storybook", "anime_cinematic"])
    .default("photorealistic"),
  characterIds: z.array(z.string()).optional().default([]),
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
  language: z.enum(["english", "telugu", "english_telugu"]).default("english"),
  genre: z.string().trim().max(60).default("Adventure"),
  moral: z.string().trim().max(240).default(""),
  characterIds: z.array(z.string()).default([]),
  rawScript: z.string().trim().max(12000).default(""),
});

export const sceneUpdateSchema = z.object({
  projectId: z.string().min(1),
  action: z.enum(["replace_all", "add", "delete", "reorder", "update_one"]),
  sceneId: z.string().optional(),
  direction: z.enum(["left", "right"]).optional(),
  scene: z.any().optional(),
  scenes: z.array(z.any()).optional(),
  script: z.any().optional(),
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
      captionStyle: z
        .enum(["word_pop", "action_hook", "cinema", "bold", "minimal", "none"])
        .optional(),
      hookTitle: z.string().trim().max(80).optional(),
      endCardTop: z.string().trim().max(40).optional(),
      endCardBottom: z.string().trim().max(60).optional(),
      blurFrame: z.boolean().optional(),
      counterStart: z.number().int().min(0).max(99999999).optional(),
    })
    .optional(),
});

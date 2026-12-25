import type { Character, Scene, VisualStyle } from "@/types/studio";

export const DEMO_BACKDROPS = [
  { id: "coral-pier", url: "/demo/coral-pier.jpg", keywords: ["ocean","sea","beach","pier","lagoon","boat","island","sunset","water","coast","tropical","paradise","morning"] },
  { id: "sakura-shrine", url: "/demo/sakura-shrine.jpg", keywords: ["japan","kyoto","sakura","blossom","cherry","shrine","temple","gate","mountain","lake","petal","dawn","spring","peace"] },
  { id: "timber-cabin", url: "/demo/timber-cabin.jpg", keywords: ["cabin","house","home","forest","pine","wood","cozy","night","twilight","evening","smoke","warm","quiet","sleep"] },
  { id: "jade-cascade", url: "/demo/jade-cascade.jpg", keywords: ["jungle","waterfall","cascade","river","emerald","nature","adventure","green","mist","cliff","leo","ellie","bird","tree"] },
  { id: "tide-lighthouse", url: "/demo/tide-lighthouse.jpg", keywords: ["lighthouse","storm","cliff","wave","dark","rain","beacon","wind","guide","lost","hope","shore","mystery"] },
  { id: "lantern-market", url: "/demo/lantern-market.jpg", keywords: ["lantern","market","harbor","street","festival","glow","lights","amber","bridge","celebration","town","city"] },
];

export const STYLE_SUFFIX: Record<VisualStyle, string> = {
  auto: "clean illustrated 2D educational cartoon animation, crisp bold outlines, expressive characters, zero watermark",
  "2d_educational": "simple 2D illustrated educational cartoon, clean bold outlines, expressive eyes and mouths, clear explanatory diagrams, reusable flat background, zero watermark",
  "2d_explainer": "clean 2D explainer vector animation, modern flat shapes, clear visual callouts and arrows, friendly narrator aesthetic, zero watermark",
  "2d_storytelling": "expressive 2D character storytelling cartoon, bold linework, warm colorful palettes, clear staging, zero watermark",
  "2d_funny": "playful 2D slapstick cartoon style, exaggerated facial expressions, snappy poses, bright cheerful backgrounds, zero watermark",
  "2d_flat": "minimalist 2D flat geometric illustration, cohesive pastel/vibrant palette, crisp vector silhouettes, zero watermark",
  "3d_kids": "colorful 3D animated children's cartoon, soft global illumination, friendly big-eyed proportions, smooth motion, zero watermark",
  "3d_animal": "high-end 3D animal adventure cartoon, expressive fur and eyes, lush sunlit environments, cinematic depth, zero watermark",
  stickman: "clean expressive stickman animation on crisp minimal background, bold strokes, punchy motion cues, zero watermark",
  whiteboard: "hand-drawn whiteboard explainer sketch style, clean marker lines on bright paper texture, educational callouts, zero watermark",
  infographic: "polished animated infographic motion graphics, clean cards, animated arrows, data callouts, crisp typography space, zero watermark",
  diagram: "clear illustrated educational diagram animation, cutaway cross-sections, labeled pathways, animated directional arrows, zero watermark",
  storybook: "hand-painted 2D animated storybook illustration, warm watercolor textures, expressive line art, gentle lighting, zero watermark",
  cinematic: "cinematic animated film frame, dramatic volumetric lighting, rich depth of field, movie-grade color grading, zero watermark",
  custom: "cohesive stylized animation frame following the user's custom style description, crisp composition, zero watermark",
  photorealistic: "ultra-photorealistic 35mm cinema photography, natural volumetric lighting, authentic textures, shallow depth of field, zero text, zero watermark",
  "3d_cartoon": "high-end 3D animated cartoon feature film style, expressive large eyes, soft global illumination, vibrant colors, crisp fur and skin textures, zero text, zero watermark",
  "3d_blocky": "stylized 3D blocky voxel adventure world, bright heroic lighting, glowing magic beams, expressive 2D-style faces on blocky characters, cinematic low-angle camera, zero text, zero watermark",
  "2d_action": "bold 2D cartoon action animation frame, thick crisp dark outlines, vibrant flat-shaded colors, dramatic anime speed lines and glowing energy slashes, expressive faces, zero text, zero watermark",
  "2d_storybook": "hand-painted 2D animated storybook illustration, warm watercolor textures, expressive line art, gentle cinematic lighting, zero text, zero watermark",
  anime_cinematic: "cinematic anime film frame, lush painted backgrounds, golden atmospheric lighting, expressive characters, crisp line work, zero text, zero watermark",
};

export function pickDemoBackdrop(text: string, index: number): string {
  const lower = text.toLowerCase();
  let best = DEMO_BACKDROPS[index % DEMO_BACKDROPS.length];
  let bestScore = 0;
  for (const b of DEMO_BACKDROPS) {
    const score = b.keywords.reduce((acc, k) => acc + (lower.includes(k) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = b;
    }
  }
  return best.url;
}

export function buildCharacterBibleBlock(characters: Character[]): {
  positive: string;
  negative: string;
} {
  if (!characters.length) {
    return { positive: "", negative: "blurry, distorted, low quality, watermark, text overlay" };
  }
  const positive = characters
    .map(
      (c) =>
        `CHARACTER [${c.id.slice(0, 8)}] ${c.name} (${c.characterType}): ${c.description}. Appearance: ${c.appearance}. Colors & Clothes: ${c.colorsClothes}. Personality: ${c.personality}. Keep exact same appearance, colors, clothes, and proportions.`
    )
    .join(" | ");
  const negative = Array.from(
    new Set(
      characters
        .map((c) => c.negativePrompt)
        .filter(Boolean)
        .concat(["blurry", "watermark", "text overlay"])
    )
  ).join(", ");
  return { positive, negative };
}

export function buildSceneImagePrompt(params: {
  scene: Scene;
  characters: Character[];
  visualStyle: VisualStyle;
  expression: string;
  userPrompt?: string;
}): { prompt: string; negativePrompt: string } {
  const bible = buildCharacterBibleBlock(params.characters);
  const core = params.userPrompt?.trim() || `${params.scene.description}. Background: ${params.scene.background}.`;
  const parts = [
    core,
    `Expression: ${params.expression}.`,
    `Camera: ${params.scene.cameraDirection}.`,
    bible.positive ? `Character Bible Consistency: ${bible.positive}` : "",
    STYLE_SUFFIX[params.visualStyle],
  ].filter(Boolean);
  return { prompt: parts.join(" "), negativePrompt: bible.negative };
}

const CAMERAS = [
  "Slow cinematic push-in dolly shot",
  "Gentle aerial pull-back reveal",
  "Smooth pan right following subject",
  "Low-angle hero tracking shot",
  "Soft handheld close-up with shallow depth of field",
];

/**
 * Local ₹0 Smart Script Splitter: turns ANY pasted English/Telugu script into
 * structured scenes, speaker dialogues, camera directions, and starter backdrops.
 * Does NOT fabricate AI story text — strictly parses what the user supplied.
 */
export function splitScriptLocally(params: {
  rawScript: string;
  title: string;
  characters: Character[];
  durationSec: number;
}): Scene[] {
  const clean = params.rawScript.trim();
  const baseText =
    clean ||
    `NARRATOR: ${params.title}. A golden morning unfolds over a hidden paradise.`;

  let blocks = baseText
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 1 && blocks[0].includes("\n")) {
    blocks = blocks[0]
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
  }
  if (blocks.length === 1) {
    const sentences = blocks[0].match(/[^.!?।]+[.!?।]*/g)?.map((s) => s.trim()).filter(Boolean);
    if (sentences && sentences.length > 1) blocks = sentences;
  }

  return blocks.slice(0, 12).map((block, idx) => {
    const lines = block
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);

    const dialogues = lines.map((line, lIdx) => {
      const match = line.match(/^([A-Za-z\u0C00-\u0C7F0-9 _'-]{1,28}):\s*(.+)$/);
      if (match) {
        const speakerRaw = match[1].trim().toUpperCase();
        const foundChar = params.characters.find(
          (c) => c.name.toUpperCase() === speakerRaw
        );
        return {
          id: `dlg-${Date.now()}-${idx}-${lIdx}`,
          speaker: foundChar ? foundChar.name.toUpperCase() : speakerRaw,
          characterId: foundChar?.id,
          text: match[2].trim(),
          emotion: "friendly",
        };
      }
      return {
        id: `dlg-${Date.now()}-${idx}-${lIdx}`,
        speaker: "NARRATOR",
        text: line,
        emotion: "neutral",
      };
    });

    const joinedText = dialogues.map((d) => d.text).join(" ");
    const wordCount = joinedText.split(/\s+/).filter(Boolean).length;
    const estDuration = Math.max(4, Math.min(12, Math.round((wordCount / 2.4 + 1.5) * 2) / 2));

    const matchedCharIds = Array.from(
      new Set(
        dialogues
          .map((d) => d.characterId)
          .filter((id): id is string => Boolean(id))
      )
    );

    return {
      id: `scn-${Date.now()}-${idx}`,
      position: idx,
      title: `Scene ${idx + 1}`,
      description: joinedText,
      background: pickBackgroundLabel(joinedText),
      cameraDirection: CAMERAS[idx % CAMERAS.length],
      sfxSuggestion: pickSfxSuggestion(joinedText),
      durationSec: estDuration,
      expression: "friendly",
      characterIds: matchedCharIds,
      imageUrl: pickDemoBackdrop(joinedText, idx),
      musicVolume: 0.25,
      sfxVolume: 0.6,
      sfxStartSec: 0,
      dialogues,
    };
  });
}

function pickBackgroundLabel(text: string): string {
  const l = text.toLowerCase();
  if (/(waterfall|jungle|forest|river|cascade)/.test(l)) return "Lush tropical jungle waterfall with morning sunbeams";
  if (/(lighthouse|storm|cliff|wave)/.test(l)) return "Coastal sea cliffs with striped lighthouse at blue hour";
  if (/(sakura|kyoto|blossom|shrine|torii|temple)/.test(l)) return "Misty mountain lake with blooming cherry blossoms and torii gate";
  if (/(cabin|pine|fire|smoke|cozy)/.test(l)) return "Rustic timber cabin in twilight pine forest";
  if (/(lantern|market|harbor|festival)/.test(l)) return "Warm lantern-lit harbor boardwalk with evening reflections";
  return "Golden-hour turquoise lagoon and wooden pier";
}

function pickSfxSuggestion(text: string): string {
  const l = text.toLowerCase();
  if (/(waterfall|river|jungle)/.test(l)) return "Jungle ambience + flowing water";
  if (/(bird|morning|chirp)/.test(l)) return "Birds chirping";
  if (/(storm|rain|wave|lighthouse)/.test(l)) return "Ocean waves + gentle rain";
  if (/(magic|sparkle|glow|lantern)/.test(l)) return "Magical shimmer effect";
  if (/(walk|run|step|trail)/.test(l)) return "Soft footsteps";
  return "Subtle warm ambient pad";
}

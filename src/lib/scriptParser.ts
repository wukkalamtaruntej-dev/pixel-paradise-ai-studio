import crypto from "crypto";
import { pickDemoBackdrop, STYLE_SUFFIX } from "./prompts";
import type {
  AnimationEngine,
  CharacterArchetype,
  CreationMode,
  DiagramInstruction,
  DiagramType,
  LanguageCode,
  ProjectCharacter,
  QualityPreset,
  Scene,
  VisualStyle,
  VoiceSetting,
  VoiceType,
} from "@/types/studio";

export interface ParsedScriptResult {
  title: string;
  summary: string;
  moral: string;
  resolvedStyle: VisualStyle;
  resolvedEngine: "2d_scripted" | "generative_ai" | "hybrid";
  characters: ProjectCharacter[];
  voiceSettings: VoiceSetting[];
  scenes: Scene[];
  parserSource: "local_deterministic" | "gemini_llm";
  rawScript: string;
}

const DEFAULT_NEGATIVE =
  "character inconsistency, flickering, distorted faces, extra limbs, incorrect clothing, random color changes, duplicate characters, unnatural motion, unwanted text, poor anatomy, watermark";

const TWO_D_STYLES = new Set<VisualStyle>([
  "2d_educational",
  "2d_explainer",
  "2d_storytelling",
  "2d_funny",
  "2d_flat",
  "stickman",
  "whiteboard",
  "infographic",
  "diagram",
  "storybook",
  "2d_storybook",
  "2d_action",
]);

function seedFromString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 2147483647;
}

export function detectStyleFromText(text: string, requested: VisualStyle): VisualStyle {
  if (requested !== "auto") return requested;
  const l = text.toLowerCase();
  if (/whiteboard|sketch|marker|draw on/.test(l)) return "whiteboard";
  if (/stickman|stick figure/.test(l)) return "stickman";
  if (/cross[- ]?section|cutaway|diagram|roots|xylem|transport|photosynthesis|how .* work|explain|student|scientist/.test(l)) {
    return "2d_educational";
  }
  if (/infographic|timeline|chart|flowchart|compare/.test(l)) return "infographic";
  if (/3d|pixar|disney|blocky|voxel|lion|elephant|rabbit|animal adventure/.test(l)) {
    return /lion|elephant|rabbit|bird|jungle|forest|animal/.test(l) ? "3d_animal" : "3d_kids";
  }
  if (/bedtime|lullaby|storybook|watercolor/.test(l)) return "storybook";
  if (/cinematic|movie|realistic|35mm/.test(l)) return "cinematic";
  if (/funny|comedy|laugh|joke/.test(l)) return "2d_funny";
  return "2d_educational";
}

export function resolveEngine(
  requested: AnimationEngine,
  style: VisualStyle,
  hasDiagrams: boolean
): "2d_scripted" | "generative_ai" | "hybrid" {
  if (requested !== "auto") return requested;
  if (TWO_D_STYLES.has(style) || hasDiagrams) return "2d_scripted";
  if (style === "3d_kids" || style === "3d_animal" || style === "3d_cartoon" || style === "cinematic" || style === "photorealistic") {
    return hasDiagrams ? "hybrid" : "generative_ai";
  }
  return "2d_scripted";
}

function classifyCharacter(name: string, contextText: string): {
  archetype: CharacterArchetype;
  species: string;
  voiceType: VoiceType;
  voiceDescription: string;
  clothing: string;
  primaryColor: string;
  accentColor: string;
  isAnthropomorphic: boolean;
} {
  const n = name.toLowerCase();
  const c = contextText.toLowerCase();

  if (n.includes("narrator") || n === "vo" || n.includes("voice")) {
    return {
      archetype: "narrator",
      species: "narrator",
      voiceType: "friendly_narrator",
      voiceDescription: "Clear warm storytelling voice",
      clothing: "",
      primaryColor: "#94a3b8",
      accentColor: "#fbbf24",
      isAnthropomorphic: false,
    };
  }
  if (n.includes("tree") || (c.includes("talking tree") && n.includes("tree")) || c.includes(`${n} the tree`)) {
    return {
      archetype: "talking_tree",
      species: "anthropomorphic tree",
      voiceType: "deep_funny",
      voiceDescription: "Warm friendly wise tree voice",
      clothing: "Leafy green crown & bark texture",
      primaryColor: "#22c55e",
      accentColor: "#92400e",
      isAnthropomorphic: true,
    };
  }
  if (n.includes("scientist") || n.includes("doctor") || n.includes("dr") || n.includes("professor") || n.includes("teacher")) {
    return {
      archetype: "human_scientist",
      species: "human",
      voiceType: "friendly_narrator",
      voiceDescription: "Clear encouraging adult educational voice",
      clothing: "White lab coat, glasses, blue tie",
      primaryColor: "#f8fafc",
      accentColor: "#38bdf8",
      isAnthropomorphic: false,
    };
  }
  if (n.includes("student") || n.includes("kid") || n.includes("boy") || n.includes("girl") || n.includes("child")) {
    return {
      archetype: "human_student",
      species: "human",
      voiceType: "cute_child",
      voiceDescription: "Curious youthful voice",
      clothing: "Casual bright hoodie & backpack",
      primaryColor: "#f59e0b",
      accentColor: "#6366f1",
      isAnthropomorphic: false,
    };
  }
  if (n.includes("lion") || n === "leo") {
    return {
      archetype: "animal_lion",
      species: "lion",
      voiceType: "cute_child",
      voiceDescription: "Friendly young energetic voice",
      clothing: /scarf|bandana/.test(c) ? "Teal scarf" : "Playful explorer scarf",
      primaryColor: "#f59e0b",
      accentColor: "#14b8a6",
      isAnthropomorphic: true,
    };
  }
  if (n.includes("bird") || n.includes("parrot") || n.includes("chirp")) {
    return {
      archetype: "animal_bird",
      species: "bird",
      voiceType: "funny_energetic",
      voiceDescription: "Cheerful light energetic voice",
      clothing: "Fluffy bright feathers",
      primaryColor: "#38bdf8",
      accentColor: "#facc15",
      isAnthropomorphic: true,
    };
  }
  if (n.includes("rabbit") || n.includes("bunny") || n.includes("mom") || n.includes("mother")) {
    return {
      archetype: "animal_rabbit",
      species: "rabbit",
      voiceType: "soft_gentle",
      voiceDescription: "Soft gentle caring voice",
      clothing: "Soft pastel ribbon",
      primaryColor: "#e2e8f0",
      accentColor: "#f472b6",
      isAnthropomorphic: true,
    };
  }
  if (n.includes("elephant") || n === "ellie") {
    return {
      archetype: "animal_elephant",
      species: "elephant",
      voiceType: "soft_gentle",
      voiceDescription: "Gentle kind youthful voice",
      clothing: "Pastel yellow satchel",
      primaryColor: "#94a3b8",
      accentColor: "#f472b6",
      isAnthropomorphic: true,
    };
  }
  if (/book|planet|earth|water|drop|cell|heart|sun|atom|robot/.test(n)) {
    return {
      archetype: "talking_object",
      species: "talking object",
      voiceType: "funny_energetic",
      voiceDescription: "Playful expressive cartoon voice",
      clothing: "Expressive eyes and arms",
      primaryColor: "#38bdf8",
      accentColor: "#a855f7",
      isAnthropomorphic: true,
    };
  }
  return {
    archetype: "human_presenter",
    species: "human",
    voiceType: "friendly_narrator",
    voiceDescription: "Friendly expressive voice",
    clothing: "Colorful casual outfit",
    primaryColor: "#8b5cf6",
    accentColor: "#22d3ee",
    isAnthropomorphic: false,
  };
}

function detectDiagrams(text: string): DiagramInstruction[] {
  const l = text.toLowerCase();
  const out: DiagramInstruction[] = [];
  const push = (type: DiagramType, label: string, color: string, direction?: DiagramInstruction["direction"], detail?: string) => {
    if (!out.some((d) => d.type === type)) {
      out.push({ id: `diag-${type}-${crypto.randomUUID().slice(0, 6)}`, type, label, color, direction, detail });
    }
  };

  if (/cross[- ]?section|cutaway|inside (every |the )?tree|trunk|xylem|phloem|pathway/.test(l)) {
    push("tree_cross_section", "Tree Cross-Section", "#38bdf8", "up", "Illustrative cutaway showing internal transport vessels");
  }
  if (/root|underground|soil/.test(l)) {
    push("roots", "Underground Roots", "#a16207", "up", "Roots absorbing water & minerals from soil");
  }
  if (/arrow|moving upward|moves up|transport|water .* up|travel/.test(l)) {
    push("upward_arrows", "Upward Flow Arrows", "#22d3ee", "up", "Animated directional pathway arrows");
  }
  if (/thought bubble|imagine|wonder|thinking|idea/.test(l)) {
    push("thought_bubble", "Thought Bubble", "#e2e8f0", "in", "Illustrated concept inside thought bubble");
  }
  if (/particle|molecule|nutrient|mineral|droplet|oxygen|carbon/.test(l)) {
    push("particles", "Moving Particles", "#34d399", "up", "Animated nutrient/water droplets");
  }
  if (/compare|side by side|versus|\bvs\b|difference/.test(l)) {
    push("comparison", "Side-by-Side Comparison", "#fbbf24", "right", "Compare two concepts clearly");
  }
  if (/flowchart|step|process|cycle/.test(l)) {
    push("flowchart", "Process Flowchart", "#a78bfa", "right", "Sequential educational step boxes");
  }
  if (/timeline|history|over time|years/.test(l)) {
    push("timeline", "Timeline", "#60a5fa", "right", "Ordered sequence timeline");
  }
  return out;
}

function detectExpressions(text: string): string[] {
  const l = text.toLowerCase();
  const list: string[] = [];
  if (/happy|smile|smiling|joy|cheerful|excited|wow|yay/.test(l)) list.push("happy");
  if (/surpris|shock|whoa|amazing|suddenly/.test(l)) list.push("surprised");
  if (/sad|lost|cry|lonely|sorry/.test(l)) list.push("sad");
  if (/angry|mad|furious|shout/.test(l)) list.push("angry");
  if (/confus|how |why\?|wonder|puzzle/.test(l)) list.push("confused");
  if (/curious|ask|question|look|explore/.test(l)) list.push("curious");
  return list.length ? Array.from(new Set(list)) : ["friendly"];
}

function detectGestures(text: string): string[] {
  const l = text.toLowerCase();
  const list: string[] = [];
  if (/point|show|look at|let me show/.test(l)) list.push("pointing");
  if (/wave|hello|hi |good morning|bye/.test(l)) list.push("waving");
  if (/walk|explore|go |move|travel|run/.test(l)) list.push("walking");
  if (/sit|rest|sleep|bed/.test(l)) list.push("sitting");
  if (/think|wonder|ask|explain/.test(l)) list.push("explaining");
  return list.length ? list : ["talking"];
}

function detectCamera(text: string): string {
  const l = text.toLowerCase();
  if (/zoom in|close[- ]?up|closer/.test(l)) return "zoomIn";
  if (/zoom out|wide shot|pull back/.test(l)) return "zoomOut";
  if (/pan right/.test(l)) return "panRight";
  if (/pan left/.test(l)) return "panLeft";
  if (/tilt up|look up|upward/.test(l)) return "tiltUp";
  return "static";
}

function detectSfx(text: string): string {
  const l = text.toLowerCase();
  if (/forest|tree|jungle|nature/.test(l)) return "Forest ambience & soft breeze";
  if (/bird|chirp/.test(l)) return "Birds chirping";
  if (/water|rain|river|waterfall|root/.test(l)) return "Gentle flowing water";
  if (/magic|sparkle|glow/.test(l)) return "Soft magical chime";
  if (/lab|science|diagram|explain/.test(l)) return "Subtle pop & whoosh cues";
  return "Gentle ambient bed";
}

export function buildInternalPrompts(params: {
  style: VisualStyle;
  customStyleNote?: string;
  quality: QualityPreset;
  background: string;
  action: string;
  expression: string;
  camera: string;
  lighting: string;
  durationSec: number;
  language: LanguageCode;
  characters: ProjectCharacter[];
  dialogueText: string;
}): {
  imagePrompt: string;
  animationPrompt: string;
  speechPrompt: string;
  negativePrompt: string;
} {
  const styleText = params.style === "custom" && params.customStyleNote
    ? params.customStyleNote
    : STYLE_SUFFIX[params.style] || STYLE_SUFFIX["2d_educational"];
  const qualText =
    params.quality === "cinema"
      ? "ultra crisp cinematic detail, rich color depth"
      : params.quality === "hd"
        ? "clean high-definition crisp outlines, vibrant balanced lighting"
        : "clean clear educational composition";

  const charBlock = params.characters.length
    ? params.characters
        .map((c) => `${c.name} (${c.appearance}, ${c.clothing || c.colors}, seed:${c.seed})`)
        .join("; ")
    : "clean illustrated educational scene";

  const imagePrompt = `${charBlock}. Action: ${params.action}. Expression: ${params.expression}. Environment: ${params.background}. Lighting: ${params.lighting}. Camera: ${params.camera}. Style: ${styleText}. Quality: ${qualText}.`;

  const animationPrompt = `Keep exact character consistency (${charBlock}). Smooth motion: ${params.action}, expressive blinking eyes and talking mouth sync, ${params.expression} facial expression, gentle environmental movement, camera ${params.camera}, duration ${params.durationSec}s, ${styleText}.`;

  const primaryChar = params.characters[0];
  const speechPrompt = primaryChar
    ? `Speaker: ${primaryChar.name} | Voice: ${primaryChar.voiceDescription} | Language: ${params.language} | Tone: ${params.expression} | Line: "${params.dialogueText}"`
    : `Narrator | Clear storytelling voice | Language: ${params.language} | Tone: ${params.expression} | Line: "${params.dialogueText}"`;

  return {
    imagePrompt,
    animationPrompt,
    speechPrompt,
    negativePrompt: DEFAULT_NEGATIVE,
  };
}

export function parseScriptLocally(params: {
  mode: CreationMode;
  input: string;
  requestedStyle: VisualStyle;
  customStyleNote?: string;
  language: LanguageCode;
  targetDurationSec?: number;
  quality: QualityPreset;
  requestedEngine: AnimationEngine;
}): ParsedScriptResult {
  const raw = params.input.trim();
  const resolvedStyle = detectStyleFromText(raw, params.requestedStyle);

  // Extract explicit Title if present
  let title = "";
  const titleMatch = raw.match(/^\s*title\s*[:\-]\s*(.+)$/im);
  if (titleMatch) title = titleMatch[1].trim();
  if (!title) {
    const firstLine = raw.split(/\n+/).find((l) => l.trim().length > 2) || "My Animated Video";
    title = firstLine
      .replace(/^scene\s*\d+\s*[:\-]?\s*/i, "")
      .replace(/^[A-Za-z ]+:\s*/, "")
      .slice(0, 48)
      .trim();
  }

  // Split into explicit scenes if "Scene X:" headings exist, else smart paragraph/sentence chunks
  const hasExplicitScenes = /^\s*scene\s+\d+\s*[:\-]?/im.test(raw);
  const rawBlocks: string[] = [];

  if (hasExplicitScenes) {
    const cleaned = raw.replace(/^\s*title\s*[:\-].*$/gim, "").trim();
    const parts = cleaned.split(/(?=^\s*scene\s+\d+\s*[:\-]?)/im).map((p) => p.trim()).filter(Boolean);
    rawBlocks.push(...parts);
  } else {
    const cleaned = raw.replace(/^\s*title\s*[:\-].*$/gim, "").trim();
    const paras = cleaned.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean);
    if (paras.length >= 2) {
      rawBlocks.push(...paras);
    } else {
      const lines = cleaned.split(/\n+/).map((l) => l.trim()).filter(Boolean);
      if (lines.length >= 2) {
        rawBlocks.push(...lines);
      } else {
        const sentences = cleaned.match(/[^.!?।]+[.!?।]*/g)?.map((s) => s.trim()).filter(Boolean) || [cleaned];
        if (sentences.length >= 3) {
          for (let i = 0; i < sentences.length; i++) rawBlocks.push(sentences[i]);
        } else {
          rawBlocks.push(...sentences);
        }
      }
    }
  }

  // Discover characters from speaker tags AND free-form description keywords
  const charMap = new Map<string, ProjectCharacter>();
  const ensureChar = (rawName: string, ctx: string): ProjectCharacter => {
    const cleanName = rawName.trim().replace(/\s+/g, " ");
    const key = cleanName.toLowerCase();
    if (charMap.has(key)) return charMap.get(key)!;
    const cls = classifyCharacter(cleanName, ctx);
    const id = `char_${String(charMap.size + 1).padStart(2, "0")}`;
    const c: ProjectCharacter = {
      id,
      name: cleanName.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase()),
      species: cls.species,
      archetype: cls.archetype,
      description: `${cleanName} (${cls.species}) extracted automatically from your script.`,
      appearance: cls.isAnthropomorphic
        ? `Expressive 2D/3D cartoon ${cls.species} with big eyes, clear blinking eyelids, and talking mouth`
        : `Friendly cartoon ${cls.species} with expressive face, clean outlines, and clear gestures`,
      colors: `${cls.primaryColor}, ${cls.accentColor}`,
      clothing: cls.clothing,
      personality: cls.voiceType === "cute_child" ? "Curious and friendly" : "Warm and expressive",
      voiceType: cls.voiceType,
      voiceDescription: cls.voiceDescription,
      referencePrompt: `Full body ${cleanName}, ${cls.species}, ${cls.clothing || cls.primaryColor}, consistent ${STYLE_SUFFIX[resolvedStyle]}`,
      seed: seedFromString(`${title}-${cleanName}`),
      isAnthropomorphic: cls.isAnthropomorphic,
      primaryColor: cls.primaryColor,
      accentColor: cls.accentColor,
    };
    charMap.set(key, c);
    return c;
  };

  // Pre-scan prose for characters when in description mode or implicit scripts
  const lowerRaw = raw.toLowerCase();
  const autoNouns: Array<[RegExp, string]> = [
    [/\btalking tree\b|\bcartoon tree\b|\bexpressive eyes\b.*\btree\b|\blarge .*tree\b/, "Tree"],
    [/\bbaby lion\b|\bleo\b/, "Leo"],
    [/\bblue bird\b|\bsmall bird\b|\blittle bird\b/, "Blue Bird"],
    [/\bbaby elephant\b|\bellie\b/, "Ellie"],
    [/\brabbit\b|\bbunny\b/, "Rabbit"],
    [/\bstudent\b/, "Student"],
    [/\bscientist\b|\bprofessor\b/, "Scientist"],
    [/\bteacher\b/, "Teacher"],
  ];
  for (const [re, label] of autoNouns) {
    if (re.test(lowerRaw)) ensureChar(label, raw);
  }

  let totalDiagrams = 0;
  const parsedScenes: Scene[] = rawBlocks.slice(0, 14).map((block, idx) => {
    const headerMatch = block.match(/^\s*scene\s+(\d+)\s*(?:[:\-]\s*(.*))?$/im);
    const sceneHeading = headerMatch?.[2]?.trim() || "";
    const lines = block
      .replace(/^\s*scene\s+\d+\s*(?:[:\-]\s*.*)?$/im, "")
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);

    const dialogues: Scene["dialogues"] = [];
    const visualNotes: string[] = [];
    let narration = "";
    let explicitDuration = 0;
    const sceneCharIds: string[] = [];

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const durM = line.match(/^duration\s*[:\-]\s*(\d+(?:\.\d+)?)\s*s?/i);
      if (durM) {
        explicitDuration = Number(durM[1]);
        continue;
      }

      // Pattern: "Speaker: text" on one line OR "Speaker:" followed by next line
      const sameLineSpeaker = line.match(/^([A-Za-z\u0C00-\u0C7F0-9 _'.-]{2,26}):\s*(.+)$/);
      const headerOnlySpeaker = line.match(/^([A-Za-z\u0C00-\u0C7F0-9 _'.-]{2,26}):\s*$/);

      if (headerOnlySpeaker && li + 1 < lines.length) {
        const spk = headerOnlySpeaker[1].trim();
        const txt = lines[++li].trim();
        if (/^(background|camera|sfx|music|diagram|lighting|visual|transition)$/i.test(spk)) {
          visualNotes.push(`${spk}: ${txt}`);
        } else if (/^(narrator|vo|voice[- ]?over)$/i.test(spk)) {
          narration = narration ? `${narration} ${txt}` : txt;
          const nc = ensureChar("Narrator", raw);
          dialogues.push({ id: `dlg-${idx}-${dialogues.length}`, speaker: "NARRATOR", characterId: nc.id, text: txt });
        } else {
          const ch = ensureChar(spk, block);
          if (!sceneCharIds.includes(ch.id)) sceneCharIds.push(ch.id);
          dialogues.push({ id: `dlg-${idx}-${dialogues.length}`, speaker: ch.name.toUpperCase(), characterId: ch.id, text: txt });
        }
      } else if (sameLineSpeaker) {
        const spk = sameLineSpeaker[1].trim();
        const txt = sameLineSpeaker[2].trim();
        if (/^(background|camera|sfx|music|diagram|lighting|visual|transition)$/i.test(spk)) {
          visualNotes.push(`${spk}: ${txt}`);
        } else if (/^(narrator|vo|voice[- ]?over)$/i.test(spk)) {
          narration = narration ? `${narration} ${txt}` : txt;
          const nc = ensureChar("Narrator", raw);
          dialogues.push({ id: `dlg-${idx}-${dialogues.length}`, speaker: "NARRATOR", characterId: nc.id, text: txt });
        } else {
          const ch = ensureChar(spk, block);
          if (!sceneCharIds.includes(ch.id)) sceneCharIds.push(ch.id);
          dialogues.push({ id: `dlg-${idx}-${dialogues.length}`, speaker: ch.name.toUpperCase(), characterId: ch.id, text: txt });
        }
      } else {
        visualNotes.push(line);
      }
    }

    // If no explicit dialogues found in this block, preserve prose as narration (description/direct script)
    const combinedNotes = [sceneHeading, ...visualNotes].filter(Boolean).join(" ");
    if (!dialogues.length) {
      const spoken = combinedNotes || block;
      const nc = ensureChar("Narrator", raw);
      narration = spoken;
      dialogues.push({ id: `dlg-${idx}-0`, speaker: "NARRATOR", characterId: nc.id, text: spoken });
    }

    const fullContext = `${combinedNotes} ${dialogues.map((d) => d.text).join(" ")}`;
    const diagrams = detectDiagrams(fullContext);
    totalDiagrams += diagrams.length;

    // Match mentioned characters into this scene if speaker wasn't explicit
    for (const ch of charMap.values()) {
      if (ch.archetype === "narrator") continue;
      if (fullContext.toLowerCase().includes(ch.name.toLowerCase()) || fullContext.toLowerCase().includes(ch.species.split(" ")[0])) {
        if (!sceneCharIds.includes(ch.id)) sceneCharIds.push(ch.id);
      }
    }
    if (!sceneCharIds.length) {
      const firstNonNarrator = Array.from(charMap.values()).find((c) => c.archetype !== "narrator");
      if (firstNonNarrator) sceneCharIds.push(firstNonNarrator.id);
    }

    const expressions = detectExpressions(fullContext);
    const gestures = detectGestures(fullContext);
    const camera = detectCamera(fullContext);
    const sfx = detectSfx(fullContext);
    const background = /lab|science|classroom/.test(fullContext.toLowerCase())
      ? "Bright illustrated science classroom / lab"
      : /root|underground|cross[- ]?section|cutaway|soil/.test(fullContext.toLowerCase())
        ? "Tree cross-section & underground soil cutaway"
        : /forest|jungle|tree|meadow|park/.test(fullContext.toLowerCase())
          ? "Sunny colorful illustrated forest"
          : /night|bedtime|moon|star|sleep/.test(fullContext.toLowerCase())
            ? "Calm starry night sky & glowing hills"
            : "Colorful illustrated educational background";

    const wordCount = dialogues.reduce((a, d) => a + d.text.split(/\s+/).filter(Boolean).length, 0);
    const diagExtra = diagrams.length ? 1.5 : 0;
    const estDuration = explicitDuration > 0
      ? Math.max(2, Math.min(20, explicitDuration))
      : Math.max(3.5, Math.min(12, Math.round((wordCount / 2.5 + 1.2 + diagExtra) * 2) / 2));

    const sceneChars = sceneCharIds.map((id) => Array.from(charMap.values()).find((c) => c.id === id)).filter(Boolean) as ProjectCharacter[];
    const action = visualNotes[0] || sceneHeading || dialogues[0]?.text || "Characters talk and gesture expressively";
    const engine = resolveEngine(params.requestedEngine, resolvedStyle, diagrams.length > 0);
    const prompts = buildInternalPrompts({
      style: resolvedStyle,
      customStyleNote: params.customStyleNote,
      quality: params.quality,
      background,
      action,
      expression: expressions[0],
      camera,
      lighting: /night|dark|bedtime/.test(background.toLowerCase()) ? "soft moonlight" : "bright cheerful daylight",
      durationSec: estDuration,
      language: params.language,
      characters: sceneChars,
      dialogueText: dialogues.map((d) => d.text).join(" "),
    });

    const subtitleText = dialogues.map((d) => d.text).join(" ");
    return {
      id: `scene_${String(idx + 1).padStart(2, "0")}`,
      position: idx,
      title: sceneHeading ? `Scene ${idx + 1} — ${sceneHeading.slice(0, 36)}` : `Scene ${idx + 1}`,
      description: combinedNotes || dialogues[0]?.text || "",
      action,
      background,
      cameraDirection: camera,
      sfxSuggestion: sfx,
      durationSec: estDuration,
      expression: expressions[0],
      expressions,
      gestures,
      narration,
      subtitleText,
      lighting: /night|dark/.test(background.toLowerCase()) ? "soft moonlight" : "bright daylight",
      transition: idx === 0 ? "cut" : "fade",
      engine,
      characterIds: sceneCharIds,
      diagramInstructions: diagrams,
      imagePrompt: prompts.imagePrompt,
      animationPrompt: prompts.animationPrompt,
      negativePrompt: prompts.negativePrompt,
      speechPrompt: prompts.speechPrompt,
      approved: false,
      fx: diagrams.length ? "sunbeams" : "clear",
      grade: /night|bedtime/.test(background.toLowerCase()) ? "moody" : "natural",
      imageUrl: pickDemoBackdrop(fullContext, idx),
      musicVolume: 0.22,
      sfxVolume: 0.5,
      sfxStartSec: 0,
      dialogues,
    };
  });

  // Optional scaling if user requested a specific target duration
  if (params.targetDurationSec && params.targetDurationSec > 0 && parsedScenes.length) {
    const sum = parsedScenes.reduce((a, s) => a + s.durationSec, 0) || 1;
    const ratio = params.targetDurationSec / sum;
    parsedScenes.forEach((sc) => {
      sc.durationSec = Math.max(2.5, Math.min(20, Math.round(sc.durationSec * ratio * 2) / 2));
    });
  }

  const characters = Array.from(charMap.values());
  const voiceSettings: VoiceSetting[] = characters.map((c) => ({
    speaker: c.name.toUpperCase(),
    voiceType: c.voiceType,
    speed: c.archetype === "narrator" ? 0.96 : 1.0,
    pitch: 0,
  }));
  if (!voiceSettings.some((v) => v.speaker === "NARRATOR")) {
    voiceSettings.unshift({ speaker: "NARRATOR", voiceType: "friendly_narrator", speed: 0.96, pitch: 0 });
  }

  const moralMatch = raw.match(/moral\s*(?:about|is|:)?\s*([^.\n]+)/i);
  const moral = moralMatch ? moralMatch[1].trim() : "";

  return {
    title,
    summary:
      params.mode === "description"
        ? `Generated ${parsedScenes.length}-scene ${resolvedStyle.replace(/_/g, " ")} storyboard from your description.`
        : `Parsed ${parsedScenes.length} scenes directly from your script (original dialogue preserved).`,
    moral,
    resolvedStyle,
    resolvedEngine: resolveEngine(params.requestedEngine, resolvedStyle, totalDiagrams > 0),
    characters,
    voiceSettings,
    scenes: parsedScenes,
    parserSource: "local_deterministic",
    rawScript: raw,
  };
}

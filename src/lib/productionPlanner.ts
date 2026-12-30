import crypto from "crypto";
import { z } from "zod";
import { parseScriptLocally } from "./scriptParser";
import { GEMINI_SAFETY_SETTINGS, SAFE_NEGATIVE_PROMPT, SAFE_PROMPT_SUFFIX } from "./safety";
import type {
  AnimationEngine,
  AnimationMode,
  AspectRatio,
  CharacterArchetype,
  CreationMode,
  LanguageCode,
  Project,
  ProjectCharacter,
  ProjectEnvironment,
  ProjectVisualDirection,
  QualityControlCheck,
  QualityControlReport,
  QualityPreset,
  ReferenceVideoInfo,
  Scene,
  ThreeDDirection,
  VisualStyle,
  VoiceSetting,
  VoiceType,
} from "@/types/studio";

// Strict Zod validator for LLM-generated structured production plans
export const llmProductionPlanSchema = z.object({
  project_title: z.string().min(2).max(120),
  summary: z.string().optional().default(""),
  moral: z.string().optional().default(""),
  visual_direction: z.object({
    animation_mode: z.enum(["2D", "3D", "Realistic"]).default("3D"),
    style: z.string().min(2),
    color_palette: z.array(z.string()).min(2).max(8),
    lighting: z.string().min(2),
    material_direction: z.string().min(2),
    atmosphere: z.string().min(2),
    depth_and_composition: z.string().optional().default("Layered foreground, midground, and background depth with cinematic perspective"),
  }),
  characters: z.array(
    z.object({
      internal_id: z.string().min(1),
      name: z.string().min(1),
      narrative_role: z.string().optional().default(""),
      species_or_type: z.string().optional().default("original character"),
      age_hint: z.string().optional().default(""),
      proportions: z.string().optional().default(""),
      facial_structure: z.string().optional().default(""),
      eyes: z.string().optional().default(""),
      hair_or_surface: z.string().optional().default(""),
      clothing_and_accessories: z.string().optional().default(""),
      distinguishing_features: z.string().optional().default(""),
      visual_description: z.string().min(3),
      personality: z.string().optional().default(""),
      voice_direction: z.string().optional().default(""),
      voice_type: z
        .enum(["cute_child", "funny_energetic", "friendly_narrator", "deep_funny", "soft_gentle"])
        .optional()
        .default("friendly_narrator"),
      movement_direction: z.string().optional().default(""),
      consistency_reference: z.string().optional().default(""),
      primary_color: z.string().optional().default("#6366f1"),
      accent_color: z.string().optional().default("#38bdf8"),
    })
  ),
  environments: z.array(
    z.object({
      internal_id: z.string().min(1),
      name: z.string().optional().default("Environment"),
      description: z.string().min(3),
      architecture_or_terrain: z.string().optional().default(""),
      colors_and_materials: z.string().optional().default(""),
      weather: z.string().optional().default("clear"),
      time_of_day: z.string().optional().default("daylight"),
      lighting: z.string().min(2),
      atmosphere: z.string().min(2),
    })
  ).min(1),
  scenes: z.array(
    z.object({
      scene_id: z.string().min(1),
      title: z.string().optional().default(""),
      duration_seconds: z.number().min(2).max(20).default(5),
      environment_id: z.string().min(1),
      characters: z.array(z.string()).default([]),
      action: z.string().min(2),
      expression: z.string().optional().default("expressive"),
      gesture: z.string().optional().default("natural motion"),
      dialogue: z.string().optional().default(""),
      speaker: z.string().optional().default("NARRATOR"),
      narration: z.string().optional().default(""),
      shot_type: z.string().optional().default("medium shot"),
      camera: z.string().min(2),
      lighting: z.string().min(2),
      animation_prompt: z.string().min(5),
      image_prompt: z.string().optional().default(""),
      continuity_notes: z.string().optional().default(""),
      negative_prompt: z.string().optional().default(""),
    })
  ).min(1),
});

export interface ProductionPlanResult {
  title: string;
  summary: string;
  moral: string;
  visualDirection: ProjectVisualDirection;
  resolvedStyle: VisualStyle;
  resolvedEngine: "2d_scripted" | "generative_ai" | "hybrid";
  characters: ProjectCharacter[];
  environments: ProjectEnvironment[];
  scenes: Scene[];
  voiceSettings: VoiceSetting[];
  source: "llm" | "local_dynamic";
  rawScript: string;
  notice?: string;
}

const ANTI_2D_3D_NEGATIVE =
  `flat 2D illustration, paper-cutout animation, sticker-style characters, static slideshow, repetitive character faces, identical clothing across unrelated videos, repeated generic park or classroom background, generic talking heads, frozen poses, extra limbs, distorted faces, flickering, random color changes, text artifacts, watermark, copyrighted franchise characters, ${SAFE_NEGATIVE_PROMPT}`;

const SHOT_SEQUENCE = [
  { shot: "establishing wide shot", camera: "slow aerial crane descend revealing full depth and foreground framing" },
  { shot: "medium tracking shot", camera: "smooth lateral dolly tracking subject through layered midground" },
  { shot: "low-angle hero shot", camera: "gentle upward tilt and slow push-in emphasizing 3D scale and volume" },
  { shot: "close-up emotional shot", camera: "shallow depth-of-field subtle rack focus onto sculpted facial expression" },
  { shot: "over-the-shoulder reveal", camera: "smooth arc pan revealing environment beyond subject" },
  { shot: "high-angle environmental shot", camera: "sweeping slow pull-back showing geography and spatial continuity" },
  { shot: "macro detail shot", camera: "steady creeping dolly capturing PBR surface textures and lighting" },
  { shot: "dynamic side-profile shot", camera: "glide-cam push alongside moving action with soft parallax" },
];

function uniqueProjectSeed(projectId: string, label: string): number {
  const hash = crypto.createHash("sha256").update(`${projectId}:${label}`).digest();
  return hash.readUInt32BE(0) % 2147483647;
}

interface DomainBlueprint {
  domain: string;
  match: RegExp;
  default3D: ThreeDDirection;
  palette: string[];
  lighting: string;
  materials: string;
  atmosphere: string;
  envName: string;
  envDesc: string;
  terrain: string;
  weather: string;
  timeOfDay: string;
  secondaryEnv: { name: string; desc: string; terrain: string; lighting: string; atmosphere: string };
  allowNoCharacters?: boolean;
  defaultCast: Array<{
    name: string;
    role: string;
    archetype: CharacterArchetype;
    species: string;
    ageHint: string;
    proportions: string;
    face: string;
    eyes: string;
    surface: string;
    clothing: string;
    personality: string;
    voiceType: VoiceType;
    voiceDesc: string;
    movement: string;
    distinguishing: string;
    primary: string;
    accent: string;
  }>;
}

const DOMAIN_BLUEPRINTS: DomainBlueprint[] = [
  {
    domain: "space_astronomy",
    match: /\b(space|planet|mars|moon|galaxy|orbit|(?<!paper\s)(?<!toy\s)(?<!cardboard\s)rocket|astronaut|star|solar system|black hole|cosmos|nasa|universe|nebula)\b/i,
    default3D: "realistic_3d",
    palette: ["#0b132b", "#1e3a8a", "#38bdf8", "#f59e0b", "#cbd5e1"],
    lighting: "crisp high-contrast orbital sunlight with cool blue earthshine rim light",
    materials: "brushed aerospace titanium, multi-layer gold thermal foil, micro-scratched glass visors, matte regolith dust",
    atmosphere: "vast zero-gravity vacuum contrasted against luminous nebula haze and floating ice particles",
    envName: "Orbital Research Deck & Planetary Horizon",
    envDesc: "Suspended 3D orbital station framing a curving sunlit planet below, metallic handrails, floating telemetry holopanels, starfield depth",
    terrain: "curved planetary horizon, orbital truss rings, dusty cratered surface",
    weather: "clear vacuum with drifting micrometeorite glints",
    timeOfDay: "perpetual orbital terminator",
    secondaryEnv: {
      name: "Extraterrestrial Canyon Surface",
      desc: "Vast rocky exoplanet ridge with layered iron-oxide strata, towering cliffs, low-horizon sun throwing dramatic long shadows",
      terrain: "weathered basalt boulders, fine regolith ridges, distant impact crater",
      lighting: "low-angle harsh amber sun with deep cool shadows",
      atmosphere: "thin dusty haze diffusing distant mountain silhouettes",
    },
    defaultCast: [
      {
        name: "Mission Commander",
        role: "Lead space explorer",
        archetype: "human_astronaut",
        species: "human astronaut",
        ageHint: "early 30s",
        proportions: "balanced athletic 3D hero proportions",
        face: "determined sculpted jawline, focused brow, subtle freckled bridge of nose",
        eyes: "warm dark hazel eyes reflecting holographic blue star charts",
        surface: "realistic skin with subtle subsurface scattering inside helmet reflection",
        clothing: "matte ceramic-white EVA suit with slate-blue mission stripes, amber reflective visor, stitched shoulder patch",
        personality: "calm, analytical, quietly awestruck",
        voiceType: "friendly_narrator",
        voiceDesc: "steady warm documentary explorer voice",
        movement: "deliberate weightless glides with gentle tether inertia",
        distinguishing: "tiny compass charm clipped to chest harness",
        primary: "#e2e8f0",
        accent: "#38bdf8",
      },
      {
        name: "Probe Unit",
        role: "Scout companion drone",
        archetype: "robot",
        species: "compact autonomous space probe",
        ageHint: "N/A",
        proportions: "sleek asymmetrical ovoid shell with articulated tri-arm sensor",
        face: "recessed curved optic lens glowing cyan with mechanical shutter eyelids",
        eyes: "segmented cyan optical iris that dilates while scanning",
        surface: "weathered anodized aluminum with micro-scuffs and brushed copper solar fins",
        clothing: "no clothing; modular ceramic heat-shield plates and beacon antenna",
        personality: "curious, precise, expressive through lens tilts",
        voiceType: "funny_energetic",
        voiceDesc: "crisp melodic synthetic explorer voice",
        movement: "fluid micro-thruster banking and tilted curious hovers",
        distinguishing: "amber spinning gyroscope ring inside translucent chassis",
        primary: "#94a3b8",
        accent: "#f59e0b",
      },
    ],
  },
  {
    domain: "dinosaurs_prehistoric",
    match: /\b(dinosaur|dino|t-?rex|trex|raptor|triceratops|jurassic|cretaceous|prehistoric|fossil|volcano|meteor)\b/i,
    default3D: "adventure_3d",
    palette: ["#1f2937", "#3f6212", "#ca8a04", "#b45309", "#dc2626"],
    lighting: "filtered humid primeval sunlight piercing giant fern canopies with distant volcanic amber glow",
    materials: "pebbled reptilian scales with subsurface sheen, mossy volcanic basalt, wet giant fern fronds, steaming mud",
    atmosphere: "misty humid Cretaceous air thick with drifting spores and distant volcanic ash",
    envName: "Misty Cretaceous Fern Valley",
    envDesc: "Towering ancient araucaria pines, oversized tree ferns, steaming riverbank boulders, distant smoking volcano peak",
    terrain: "muddy riverbed, moss-draped volcanic ridges, dense prehistoric undergrowth",
    weather: "humid misty overcast with golden god-rays",
    timeOfDay: "late humid afternoon",
    secondaryEnv: {
      name: "Basalt Ridge Overlook",
      desc: "Dramatic rocky plateau overlooking a migrating herd silhouette across an amber prehistoric basin",
      terrain: "stepped basalt columns, dry ash plains, scattered fossil ferns",
      lighting: "fiery dusk rim light carving dinosaur silhouettes",
      atmosphere: "warm hazy dusk with rising embers far on the horizon",
    },
    defaultCast: [
      {
        name: "Young Sauropod",
        role: "Curious prehistoric hero",
        archetype: "animal_dinosaur",
        species: "original juvenile sauropod dinosaur",
        ageHint: "juvenile",
        proportions: "long graceful curved neck, sturdy column legs, gentle wide torso",
        face: "sculpted rounded snout, subtle brow ridges, expressive nostrils",
        eyes: "large amber-gold eyes with slit depth and soft wet cornea highlights",
        surface: "moss-green and ochre pebbled hide with subtle stripe mottling along the spine",
        clothing: "natural prehistoric scales only (no clothing)",
        personality: "gentle, inquisitive, brave when protecting the herd",
        voiceType: "cute_child",
        voiceDesc: "warm resonant young creature voice",
        movement: "heavy rhythmic ground-shaking footsteps with fluid neck arcs",
        distinguishing: "tiny row of jade crest bumps along the crown",
        primary: "#4d7c0f",
        accent: "#eab308",
      },
      {
        name: "Crested Glider",
        role: "Agile prehistoric scout",
        archetype: "animal_dinosaur",
        species: "original feathered prehistoric pterosaur/bird-like glider",
        ageHint: "adult",
        proportions: "wide leathery-feathered wingspan, slender agile torso, dramatic head crest",
        face: "tapered textured beak with articulated jaw ridges",
        eyes: "sharp turquoise-ringed eyes scanning the canopy",
        surface: "rust-orange and charcoal iridescent wing filaments",
        clothing: "natural feathers and membrane patterns only",
        personality: "alert, witty, quick-reacting",
        voiceType: "funny_energetic",
        voiceDesc: "nimble sharp expressive voice",
        movement: "sweeping thermals, tight banking dives, crisp wing-tucks",
        distinguishing: "twin cobalt-tipped crest feathers",
        primary: "#c2410c",
        accent: "#0ea5e9",
      },
    ],
  },
  {
    domain: "human_body_microscopic",
    match: /\b(human body|blood|cell|dna|brain|heart|lungs|neuron|immune|bacteria|virus|microscopic|organ|artery|digestion|atom|molecule)\b/i,
    default3D: "scientific_3d",
    palette: ["#0f172a", "#991b1b", "#ef4444", "#38bdf8", "#a855f7"],
    lighting: "bioluminescent subsurface volumetric illumination with crisp translucent rim lighting",
    materials: "translucent organic membranes, glossy red biconcave discs, fibrous collagen walls, glowing electrical synapses",
    atmosphere: "fluid microscopic suspension with tiny drifting mineral motes and depth-of-field bokeh",
    envName: "Translucent Arterial Pathway",
    envDesc: "Inside a glowing 3D biological vessel tunnel lined with smooth elastic tissue walls, flowing plasma currents, pulsing ambient glow",
    terrain: "curved organic lumen walls, microscopic capillary forks, pulsing membrane ridges",
    weather: "fluid laminar current with gentle turbulence",
    timeOfDay: "internal bioluminescent glow",
    secondaryEnv: {
      name: "Neural Synapse Network",
      desc: "Vast translucent forest of branching 3D neurons firing luminous violet-cyan electrical pulses through dark indigo space",
      terrain: "branching axon fibers, dendritic filaments, luminous synapse junctions",
      lighting: "pulsing bioluminescent signal bursts",
      atmosphere: "deep microscopic stillness illuminated by traveling waves of light",
    },
    allowNoCharacters: true,
    defaultCast: [],
  },
  {
    domain: "ocean_underwater",
    match: /\b(ocean|sea|underwater|coral|reef|whale|dolphin|shark|fish|submarine|deep sea|octopus|marine|turtle|tide)\b/i,
    default3D: "realistic_3d",
    palette: ["#082f49", "#0284c7", "#14b8a6", "#fb7185", "#fde047"],
    lighting: "shimmering aquatic caustics dancing across 3D coral surfaces with fading deep-blue fog",
    materials: "wet iridescent fish scales, porous brain coral, translucent jellyfish bells, swaying kelp ribbons, sunlit bubbles",
    atmosphere: "buoyant crystalline water volume rich with rising micro-bubbles and sun-ray shafts",
    envName: "Sunlit Coral Reef Amphitheater",
    envDesc: "Multi-tiered 3D barrier reef filled with undulating sea fans, turquoise drop-offs, glittering sand ripples, dancing caustic light",
    terrain: "rippled carbonate sand, terraced coral shelves, swaying kelp forests",
    weather: "calm sunlit swell with gentle underwater current",
    timeOfDay: "bright midday penetration",
    secondaryEnv: {
      name: "Twilight Trench Glow",
      desc: "Mysterious deep pelagic canyon lit exclusively by soft bioluminescent plankton trails and drifting comb jellies",
      terrain: "steep indigo abyss walls, hydrothermal mineral vents",
      lighting: "cool cyan bioluminescence against obsidian blue",
      atmosphere: "serene weightless abyss with marine snow",
    },
    defaultCast: [
      {
        name: "Reef Guide",
        role: "Ocean traveler",
        archetype: "original_fictional",
        species: "original iridescent reef turtle",
        ageHint: "wise adult",
        proportions: "hydrodynamic sculpted shell, graceful sweeping flippers",
        face: "gentle smiling sculpted beak, textured leathery cheeks",
        eyes: "deep sea-glass dark eyes with clear water reflection",
        surface: "mosaic hexagonal teal-and-amber carapace dotted with fine barnacle detail",
        clothing: "natural patterned shell only",
        personality: "serene, observant, protective",
        voiceType: "soft_gentle",
        voiceDesc: "warm unhurried oceanic storyteller voice",
        movement: "effortless slow wing-like flipper strokes with trailing bubble streams",
        distinguishing: "golden crescent pattern etched along the front shell plate",
        primary: "#0d9488",
        accent: "#fbbf24",
      },
    ],
  },
  {
    domain: "trees_botany",
    match: /\b(tree|trees|root|roots|xylem|phloem|leaf|leaves|plant|seed|botany|photosynthesis|forest|rainforest|soil|trunk)\b/i,
    default3D: "stylized_3d",
    palette: ["#14532d", "#22c55e", "#78350f", "#38bdf8", "#fbbf24"],
    lighting: "golden-hour volumetric sunbeams streaming between layered dimensional branches",
    materials: "deeply grooved 3D bark, translucent backlit leaves, damp rich soil strata, glistening xylem water beads",
    atmosphere: "crisp living forest air with floating pollen dust motes and soft breeze",
    envName: "Sunlit Canopy & Cross-Section Grove",
    envDesc: "Towering ancient forest grove with layered foreground ferns, dimensional bark textures, and an open cutaway showing soil and glistening roots",
    terrain: "mossy loam hills, winding stone root paths, rich layered soil cutaway",
    weather: "warm breezy daylight with dancing leaf shadows",
    timeOfDay: "crisp morning sunlight",
    secondaryEnv: {
      name: "Underground Root Chamber",
      desc: "Detailed 3D soil cross-section revealing branching fibrous roots pulling glowing cyan mineral droplets upward into translucent xylem tubes",
      terrain: "pebbled topsoil, clay strata, intricate root capillaries",
      lighting: "soft backlit glowing pathway illumination",
      atmosphere: "cool subterranean clarity with floating luminous moisture droplets",
    },
    defaultCast: [
      {
        name: "Banyan Elder",
        role: "Living woodland narrator",
        archetype: "talking_tree",
        species: "original sculptural banyan spirit tree",
        ageHint: "ancient",
        proportions: "broad grounded twisted trunk, sweeping arched branch-limbs, layered volumetric leaf crown",
        face: "naturally sculpted bark cheekbones, mossy brow tufts, warm carved grin",
        eyes: "glowing amber-hazel wooden eyes nestled inside bark hollows",
        surface: "rich deeply ridged cedar bark softened with emerald velvet moss patches",
        clothing: "draped hanging aerial vines and tiny glowing blossom buds",
        personality: "patient, witty, deeply knowledgeable",
        voiceType: "deep_funny",
        voiceDesc: "warm resonant comforting woodland voice",
        movement: "slow swaying crown, expressive gentle branch gestures",
        distinguishing: "spiral sunlit moss crest wrapping above the left brow",
        primary: "#16a34a",
        accent: "#92400e",
      },
      {
        name: "Young Botanist",
        role: "Curious field learner",
        archetype: "human_student",
        species: "human field explorer",
        ageHint: "around 11",
        proportions: "appealing stylized 3D proportions with slightly expressive hands and head",
        face: "warm rounded sculpted cheeks, inquisitive upturned eyebrows, natural smile",
        eyes: "bright dark-brown expressive eyes with crisp specular glint",
        surface: "soft matte stylized skin with subtle warm cheek tint",
        clothing: "olive canvas vest over cream cotton tee, rolled cargo shorts, brass magnifying glass lanyard",
        personality: "energetic, observant, full of smart questions",
        voiceType: "cute_child",
        voiceDesc: "bright curious youthful voice",
        movement: "nimble crouched observations, eager pointing gestures",
        distinguishing: "woven ochre satchel holding pressed leaf sketchbook",
        primary: "#65a30d",
        accent: "#f59e0b",
      },
    ],
  },
  {
    domain: "historical_ancient",
    match: /\b(ancient|history|temple|empire|king|queen|pyramid|village|medieval|dynasty|monument|india|chola|maurya|egypt|rome|samurai)\b/i,
    default3D: "adventure_3d",
    palette: ["#7c2d12", "#d97706", "#f59e0b", "#1e3a8a", "#fef3c7"],
    lighting: "dramatic warm golden-hour sunlight casting long colonnade shadows with flickering brass oil lamps",
    materials: "hand-carved sandstone reliefs, oxidized bronze bells, handwoven silk textiles, dusty courtyard cobbles",
    atmosphere: "nostalgic warm incense haze carrying fine dust particles in angled sun shafts",
    envName: "Carved Sandstone Courtyard",
    envDesc: "Monumental ancient stone plaza lined with ornate pillars, bustling market awnings, reflective water stepwell catching sunset hues",
    terrain: "worn flagstone steps, sculpted stone arches, shimmering stepped tank",
    weather: "warm breezy late afternoon",
    timeOfDay: "rich amber sunset",
    secondaryEnv: {
      name: "Lantern-Lit Library Hall",
      desc: "Vaulted stone archive filled with neatly stacked palm-leaf manuscripts, bronze astrolabes, and warm oil-lamp pools",
      terrain: "carved alcoves, smooth granite floor, suspended bronze braziers",
      lighting: "warm flickering chiaroscuro glow",
      atmosphere: "hushed reverent golden air",
    },
    defaultCast: [
      {
        name: "Young Chronicler",
        role: "Curious historical witness",
        archetype: "human_historical",
        species: "human apprentice scribe",
        ageHint: "early teens",
        proportions: "graceful semi-realistic 3D proportions",
        face: "expressive finely sculpted features, observant dark brows",
        eyes: "deep espresso eyes alive with curiosity",
        surface: "warm bronze skin with subtle daylight sheen",
        clothing: "draped saffron-trimmed indigo cotton tunic, leather scroll belt, woven sandals",
        personality: "sharp-minded, respectful, adventurous",
        voiceType: "cute_child",
        voiceDesc: "clear eager young storyteller voice",
        movement: "swift respectful strides, careful handling of scrolls",
        distinguishing: "carved wooden ink stylus tucked behind ear",
        primary: "#3730a3",
        accent: "#d97706",
      },
    ],
  },
  {
    domain: "fantasy_world",
    match: /\b(fantasy|dragon|wizard|magic|spell|kingdom|floating island|crystal|fairy|myth|portal|phoenix|enchanted)\b/i,
    default3D: "fantasy_3d",
    palette: ["#1e1b4b", "#7c3aed", "#ec4899", "#22d3ee", "#fbbf24"],
    lighting: "painterly rim-lit twilight mixed with radiant crystal core illumination",
    materials: "faceted glowing quartz, brushed antique brass, embroidered velvet cloaks, translucent spell wisps",
    atmosphere: "dreamy elevated mist swirling around levitating islands and drifting runes",
    envName: "Floating Crystal Sanctuary",
    envDesc: "Sculpted marble spires anchored to levitating rocky islands connected by luminous arched bridges above violet clouds",
    terrain: "craggy sky islands, carved obsidian paths, glowing crystal pools",
    weather: "gentle drifting iridescent cloud banks",
    timeOfDay: "enchanted twilight aurora",
    secondaryEnv: {
      name: "Ember Glass Cavern",
      desc: "Towering subterranean geode lined with pulsing sapphire and rose crystal clusters reflecting on still obsidian water",
      terrain: "stepped crystal ledges, mirror-smooth subterranean lake",
      lighting: "refracted prismatic gem lighting",
      atmosphere: "ethereal echoing stillness with floating spark motes",
    },
    defaultCast: [
      {
        name: "Starlight Keeper",
        role: "Original fantasy guardian",
        archetype: "fantasy_creature",
        species: "original winged crystal-fox spirit",
        ageHint: "timeless",
        proportions: "lithe agile quadrupedal silhouette with luminous sweeping twin tails",
        face: "delicate sculpted muzzle, expressive ear tufts, serene poise",
        eyes: "luminous violet-silver eyes glowing faintly from within",
        surface: "pearlescent frost-blue fur transitioning into crystalline translucent tips",
        clothing: "floating engraved brass collar holding a miniature compass shard",
        personality: "mysterious, kind, fiercely loyal",
        voiceType: "soft_gentle",
        voiceDesc: "ethereal melodic gentle voice",
        movement: "weightless bounding leaps with shimmering ribbon trails",
        distinguishing: "tiny floating starlight halo orbiting above the left ear",
        primary: "#6366f1",
        accent: "#22d3ee",
      },
    ],
  },
  {
    domain: "friendship_story",
    match: /\b(friendship|friend|friends|school|classmates?|share|kindness|teamwork|playground|family|help|neighbor|neighborhood|park|together)\b/i,
    default3D: "kids_3d",
    palette: ["#0ea5e9", "#f97316", "#facc15", "#a855f7", "#fef9c3"],
    lighting: "warm uplifting sunlit golden afternoon with soft bounce fill across faces",
    materials: "soft woven knitwear, painted wood surfaces, crisp folded cardstock, scuffed canvas sneakers, lush grass blades",
    atmosphere: "nostalgic joyful breeze carrying dandelion seeds across warm depth-of-field backgrounds",
    envName: "Neighborhood Hilltop Workshop & Park",
    envDesc: "Sun-dappled hillside overlooking colorful neighborhood rooftops, wooden craft bench scattered with sketches, winding park path",
    terrain: "rolling grassy slope, paved cycle lane, leafy shade trees",
    weather: "bright breezy afternoon with soft cumulus clouds",
    timeOfDay: "warm golden afternoon",
    secondaryEnv: {
      name: "Cozy Community Courtyard",
      desc: "Inviting open veranda with string lights, chalk murals, planters, and warm timber benches",
      terrain: "patterned brick courtyard, wooden steps, flowerbeds",
      lighting: "warm dusk string-light bokeh",
      atmosphere: "welcoming heartfelt evening glow",
    },
    defaultCast: [
      {
        name: "Spark Maker",
        role: "Inventive dreamer",
        archetype: "human_student",
        species: "original human kid",
        ageHint: "around 10",
        proportions: "appealing stylized 3D proportions with expressive posture",
        face: "bright wide smile, softly sculpted nose, lively eyebrows",
        eyes: "warm chestnut eyes shining with enthusiasm",
        surface: "natural stylized skin with soft peach subsurface light",
        clothing: "coral knit sweater over white collar, rolled denim cuffs, mismatched bright teal sneakers",
        personality: "optimistic, creative, loyal",
        voiceType: "cute_child",
        voiceDesc: "warm energetic youthful voice",
        movement: "bouncy eager strides, expressive sketching hands",
        distinguishing: "strip of colorful tape wrapped around pencil behind ear",
        primary: "#f97316",
        accent: "#06b6d4",
      },
      {
        name: "Quiet Engineer",
        role: "Thoughtful best friend",
        archetype: "human_student",
        species: "original human kid",
        ageHint: "around 10",
        proportions: "balanced stylized 3D proportions contrasting slightly taller frame",
        face: "calm thoughtful expression that breaks into a proud grin",
        eyes: "attentive dark eyes behind slim tortoiseshell frames",
        surface: "rich warm skin tone with crisp lighting",
        clothing: "mustard utility jacket with neat patch pockets, dark joggers, yellow satchel",
        personality: "patient, clever, supportive",
        voiceType: "soft_gentle",
        voiceDesc: "friendly steady youthful voice",
        movement: "careful precise hand adjustments, encouraging nods",
        distinguishing: "small brass caliper keyring dangling from satchel",
        primary: "#eab308",
        accent: "#6366f1",
      },
    ],
  },
  {
    domain: "animal_adventure",
    match: /\b(lion|rabbit|bunny|bird|elephant|tiger|bear|fox|wolf|deer|monkey|jungle|safari|wildlife|animal)\b/i,
    default3D: "kids_3d",
    palette: ["#15803d", "#f59e0b", "#0ea5e9", "#ec4899", "#fef08a"],
    lighting: "lush volumetric daylight filtering through mossy boughs with warm rim highlights on fur and feathers",
    materials: "individual layered fur tufts, soft velvety feather barbs, dappled bark, glistening stream pebbles",
    atmosphere: "vibrant living wilderness with butterflies, mist curls, and rich foreground foliage",
    envName: "Sun-Dappled Emerald Clearing",
    envDesc: "Layered 3D woodland clearing split by a crystal brook, mossy stepping stones, sunlit wildflower banks, distant misty ridges",
    terrain: "rolling forest floor, pebbled brook banks, arching mossy roots",
    weather: "clear cheerful morning with light valley mist",
    timeOfDay: "bright golden morning",
    secondaryEnv: {
      name: "Twilight Firewood Hollow",
      desc: "Sheltered ancient hollow glowing with soft golden fireflies and deep cobalt sky peaking overhead",
      terrain: "soft moss bedding, curled roots, gentle hillside slope",
      lighting: "warm firefly key light with cool twilight fill",
      atmosphere: "cozy safe storybook stillness",
    },
    defaultCast: [], // populated strictly from characters mentioned in the actual script!
  },
];

const DEFAULT_FALLBACK_DOMAIN: DomainBlueprint = {
  domain: "original_cinematic",
  match: /.*/,
  default3D: "stylized_3d",
  palette: ["#0f172a", "#4f46e5", "#06b6d4", "#f59e0b", "#f8fafc"],
  lighting: "balanced three-point cinematic lighting with warm key light and subtle cool rim",
  materials: "refined stylized PBR surfaces, textured fabrics, realistic metal and stone reflections",
  atmosphere: "clean atmospheric depth with subtle bokeh and layered perspective",
  envName: "Story-Specific 3D Stage",
  envDesc: "Custom sculpted 3D environment shaped directly by the setting, props, and mood described in the script",
  terrain: "layered foreground framing, detailed midground action stage, atmospheric distant skyline",
  weather: "matched to narrative mood",
  timeOfDay: "cinematic golden hour",
  secondaryEnv: {
    name: "Dramatic Reveal Vista",
    desc: "Expanded wide-angle 3D vista revealing the full scope and atmosphere of the story's climax",
    terrain: "sweeping layered landscape or architectural reveal",
    lighting: "high-contrast sculptural backlight",
    atmosphere: "immersive depth-of-field haze",
  },
  defaultCast: [],
};

const THREE_D_DIRECTION_LABELS: Record<ThreeDDirection, string> = {
  auto: "Auto-selected 3D Visual Direction",
  stylized_3d: "Stylized Cinematic 3D Animation",
  realistic_3d: "Realistic Educational 3D Visualization",
  kids_3d: "Colorful Children's 3D Animation",
  adventure_3d: "Semi-Realistic 3D Adventure",
  fantasy_3d: "Fantasy 3D Animation",
  scientific_3d: "Scientific 3D Explainer",
  preschool_3d: "Soft, Friendly Preschool 3D Animation",
};

function detectDomain(text: string): DomainBlueprint {
  let best: DomainBlueprint = DEFAULT_FALLBACK_DOMAIN;
  let bestScore = 0;

  for (const d of DOMAIN_BLUEPRINTS) {
    const flags = d.match.flags.includes("g") ? d.match.flags : `${d.match.flags}g`;
    const re = new RegExp(d.match.source, flags);
    const matches = Array.from(text.matchAll(re)).map((m) => m[0].toLowerCase());
    if (!matches.length) continue;
    const uniqueCount = new Set(matches).size;
    // Favor distinct concept matches (e.g., classmate + park + friendship) over a single incidental word
    const score = uniqueCount * 10 + matches.length;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }

  return best;
}

function buildDynamicStyleString(
  animationMode: AnimationMode,
  directionKey: ThreeDDirection,
  domain: DomainBlueprint,
  creativeDirection?: string
): string {
  const custom = creativeDirection?.trim() ? `, guided by: ${creativeDirection.trim()}` : "";
  if (animationMode === "2d") {
    return `clean expressive 2D illustrated animation tailored for ${domain.domain.replace(/_/g, " ")}${custom}`;
  }
  if (animationMode === "realistic_explainer") {
    return `photorealistic educational 3D & macro visualization, physically based materials, natural global illumination, clean depth of field${custom}`;
  }
  const base = THREE_D_DIRECTION_LABELS[directionKey] || THREE_D_DIRECTION_LABELS.stylized_3d;
  return `${base}: genuine 3D geometry with volume and depth, sculpted facial features, dimensional hair/fur/surfaces, PBR materials, soft cinematic shadows, foreground/midground/background perspective${custom}`;
}

export function buildDynamicLocalPlan(params: {
  projectId: string;
  mode: CreationMode;
  input: string;
  animationMode: AnimationMode;
  threeDDirection: ThreeDDirection;
  creativeDirection?: string;
  visualStyle: VisualStyle;
  language: LanguageCode;
  targetDurationSec?: number;
  quality: QualityPreset;
  requestedEngine: AnimationEngine;
  reusedCharacters?: ProjectCharacter[];
  referenceVideo?: ReferenceVideoInfo | null;
}): ProductionPlanResult {
  const combinedText = `${params.input}\n${params.creativeDirection || ""}`;
  const domain = detectDomain(combinedText);
  const resolvedDirection: ThreeDDirection =
    params.threeDDirection === "auto" ? domain.default3D : params.threeDDirection;

  const noTalkingChars = /without (talking )?characters|no (talking )?characters|pure (scientific|visual)/i.test(
    combinedText
  );

  // Use base parser purely to preserve exact script wording, dialogue, scenes, timings, & diagrams
  const base = parseScriptLocally({
    mode: params.mode,
    input: params.input,
    requestedStyle: params.animationMode === "2d" ? params.visualStyle : "3d_kids",
    customStyleNote: params.creativeDirection,
    language: params.language,
    targetDurationSec: params.targetDurationSec,
    quality: params.quality,
    requestedEngine: params.animationMode === "2d" ? params.requestedEngine : "generative_ai",
  });

  // Build project-specific visual direction (unique to this script!)
  const styleDesc = buildDynamicStyleString(
    params.animationMode,
    resolvedDirection,
    domain,
    params.creativeDirection
  );

  const visualDirection: ProjectVisualDirection = {
    animationMode:
      params.animationMode === "2d" ? "2D" : params.animationMode === "realistic_explainer" ? "Realistic" : "3D",
    style: styleDesc,
    directionKey: resolvedDirection,
    domain: domain.domain,
    colorPalette: domain.palette,
    lighting: domain.lighting,
    materialDirection: domain.materials,
    atmosphere: domain.atmosphere,
    depthAndComposition:
      params.animationMode === "2d"
        ? "Clean readable 2D staging with expressive silhouettes and clear diagram callouts"
        : "Layered 3D depth with distinct foreground framing, focal midground subject, volumetric background atmosphere, and shallow depth of field",
    creativeDirection: params.creativeDirection?.trim() || undefined,
  };

  // Build 2 distinct project-specific environments
  const env1: ProjectEnvironment = {
    id: `env_${params.projectId.slice(-6)}_01`,
    name: domain.envName,
    description: domain.envDesc,
    architectureOrTerrain: domain.terrain,
    colorsAndMaterials: domain.materials,
    weather: domain.weather,
    timeOfDay: domain.timeOfDay,
    lighting: domain.lighting,
    atmosphere: domain.atmosphere,
  };
  const env2: ProjectEnvironment = {
    id: `env_${params.projectId.slice(-6)}_02`,
    name: domain.secondaryEnv.name,
    description: domain.secondaryEnv.desc,
    architectureOrTerrain: domain.secondaryEnv.terrain,
    colorsAndMaterials: domain.materials,
    weather: domain.weather,
    timeOfDay: domain.timeOfDay,
    lighting: domain.secondaryEnv.lighting,
    atmosphere: domain.secondaryEnv.atmosphere,
  };
  const environments = [env1, env2];

  // Build fresh, project-scoped characters (OR reuse explicitly selected project characters ONLY!)
  let characters: ProjectCharacter[] = [];
  if (params.reusedCharacters && params.reusedCharacters.length) {
    characters = params.reusedCharacters.map((c) => ({ ...c }));
  } else if (noTalkingChars) {
    characters = [];
  } else {
    // Enrich script-extracted characters with rich domain-authentic 3D visual traits & unique seeds
    const nonNarrator = base.characters.filter((c) => c.archetype !== "narrator");
    if (nonNarrator.length) {
      characters = nonNarrator.map((c, idx) => {
        const bp = domain.defaultCast[idx % Math.max(1, domain.defaultCast.length)];
        const seed = uniqueProjectSeed(params.projectId, `${c.name}-${idx}`);
        const usesBp = Boolean(bp) && (nonNarrator.length <= 2 || c.archetype === bp.archetype);
        const visualDescription = usesBp
          ? `Original 3D ${c.species}: ${bp.proportions}; ${bp.face}; ${bp.eyes}; ${bp.surface}; ${bp.clothing}; distinguishing feature: ${bp.distinguishing}.`
          : `Original 3D ${c.species} named ${c.name}, designed specifically for "${base.title}" in a ${domain.domain.replace(/_/g, " ")} setting with distinct sculpted facial features, dimensional hair/surface textures, and custom palette (${domain.palette[idx % domain.palette.length]} & ${domain.palette[(idx + 2) % domain.palette.length]}).`;
        return {
          ...c,
          narrativeRole: usesBp ? bp.role : `Character in ${base.title}`,
          ageHint: usesBp ? bp.ageHint : "",
          proportions: usesBp ? bp.proportions : "balanced stylized 3D character proportions",
          facialStructure: usesBp ? bp.face : "distinct sculpted 3D facial geometry with expressive cheeks and brow",
          eyes: usesBp ? bp.eyes : "dimensional glossy eyes with natural cornea reflections",
          hairOrSurface: usesBp ? bp.surface : domain.materials.split(",")[0] || "detailed 3D surface texture",
          clothing: usesBp ? bp.clothing : c.clothing || `story-matched attire in ${domain.palette[(idx + 1) % domain.palette.length]}`,
          distinguishingFeatures: usesBp ? bp.distinguishing : `unique silhouette and palette accent unique to project ${params.projectId.slice(-5)}`,
          movementDirection: usesBp ? bp.movement : "fluid natural 3D body mechanics with weight and follow-through",
          appearance: visualDescription,
          consistencyReference: `project=${params.projectId}; id=${c.id}; seed=${seed}; palette=${domain.palette[idx % domain.palette.length]}`,
          referencePrompt: `Full-body 3D character turnaround sheet, ${visualDescription} Style: ${styleDesc}. Neutral studio rim lighting, clean depth, no text.`,
          seed,
          primaryColor: usesBp ? bp.primary : domain.palette[idx % domain.palette.length],
          accentColor: usesBp ? bp.accent : domain.palette[(idx + 2) % domain.palette.length],
        };
      });
    } else if (!domain.allowNoCharacters && domain.defaultCast.length) {
      characters = domain.defaultCast.map((bp, idx) => {
        const seed = uniqueProjectSeed(params.projectId, `${bp.name}-${idx}`);
        const id = `char_${params.projectId.slice(-4)}_${String(idx + 1).padStart(2, "0")}`;
        const visualDescription = `Original 3D ${bp.species}: ${bp.proportions}; ${bp.face}; ${bp.eyes}; ${bp.surface}; ${bp.clothing}; distinguishing feature: ${bp.distinguishing}.`;
        return {
          id,
          name: bp.name,
          narrativeRole: bp.role,
          species: bp.species,
          ageHint: bp.ageHint,
          proportions: bp.proportions,
          facialStructure: bp.face,
          eyes: bp.eyes,
          hairOrSurface: bp.surface,
          clothing: bp.clothing,
          distinguishingFeatures: bp.distinguishing,
          movementDirection: bp.movement,
          archetype: bp.archetype,
          description: visualDescription,
          appearance: visualDescription,
          colors: `${bp.primary}, ${bp.accent}`,
          personality: bp.personality,
          voiceType: bp.voiceType,
          voiceDescription: bp.voiceDesc,
          consistencyReference: `project=${params.projectId}; id=${id}; seed=${seed}`,
          referencePrompt: `Full-body 3D character turnaround sheet, ${visualDescription} Style: ${styleDesc}. Clean neutral rim lighting, no text.`,
          seed,
          primaryColor: bp.primary,
          accentColor: bp.accent,
        };
      });
    }
    // Always include narrator voice entry if narration exists without being forced as an on-screen avatar
    const narratorOrig = base.characters.find((c) => c.archetype === "narrator");
    if (narratorOrig) {
      const isNon2D = params.animationMode !== "2d";
      const voiceOnlyDesc = `Off-screen voice-over narrator for "${base.title}" (no forced on-screen avatar).`;
      characters.push({
        ...narratorOrig,
        description: isNon2D ? voiceOnlyDesc : narratorOrig.description,
        appearance: isNon2D ? voiceOnlyDesc : narratorOrig.appearance,
        seed: uniqueProjectSeed(params.projectId, "narrator"),
      });
    }
  }

  // Construct richly varied, project-specific cinematic scenes
  const scenes: Scene[] = base.scenes.map((sc, idx) => {
    const env = idx % 2 === 1 || idx === base.scenes.length - 1 ? env2 : env1;
    const shotPlan = SHOT_SEQUENCE[idx % SHOT_SEQUENCE.length];
    const sceneChars = characters.filter(
      (c) => c.archetype !== "narrator" && (sc.characterIds.includes(c.id) || (characters.length <= 2 && sc.characterIds.length === 0))
    );
    const activeCharText = sceneChars.length
      ? sceneChars.map((c) => `${c.name} (${c.appearance}; seed=${c.seed})`).join(" | ")
      : "No talking characters — pure visual/scientific environment focus";

    const refNote = params.referenceVideo
      ? ` Reference guidance (${params.referenceVideo.strength} strength): honor pacing and composition where compatible with chosen direction.`
      : "";

    const action = sc.action || sc.description;
    const continuityNotes = sceneChars.length
      ? `Maintain exact 3D design, proportions, clothing & colors for ${sceneChars.map((c) => `${c.name}[${c.id}]`).join(", ")} from project ${params.projectId}. Palette: ${domain.palette.join(", ")}.`
      : `Maintain consistent ${env.name} lighting, materials, and color palette (${domain.palette.join(", ")}) across project ${params.projectId}.`;

    const imagePrompt = `${styleDesc}. Shot: ${shotPlan.shot}. Subject: ${activeCharText}. Action: ${action}. Environment: ${env.name} — ${env.description}. Lighting: ${env.lighting}. Materials: ${domain.materials}. Atmosphere: ${env.atmosphere}. Palette: ${domain.palette.join(", ")}.${refNote}`;
    const animationPrompt = `${styleDesc}. Shot: ${shotPlan.shot}, Camera: ${shotPlan.camera}. Duration: ${sc.durationSec}s. Subject continuity: ${activeCharText}. Smooth 3D movement: ${action}, natural weight, blinking eyes, lip movement when speaking, living environmental motion (${env.weather}). Lighting: ${env.lighting}. ${continuityNotes}`;

    return {
      ...sc,
      environmentId: env.id,
      background: `${env.name} — ${env.description}`,
      shotType: shotPlan.shot,
      cameraDirection: shotPlan.camera,
      lighting: env.lighting,
      continuityNotes,
      engine: params.animationMode === "2d" ? "2d_scripted" : "generative_ai",
      characterIds: sceneChars.map((c) => c.id),
      imagePrompt,
      animationPrompt,
      negativePrompt: params.animationMode === "2d" ? sc.negativePrompt : ANTI_2D_3D_NEGATIVE,
      // Keep demo backdrop undefined for 3D generative mode so we NEVER pretend a recycled photo is a unique 3D render
      imageUrl: params.animationMode === "2d" ? sc.imageUrl : undefined,
    };
  });

  const voiceSettings: VoiceSetting[] = characters.map((c) => ({
    speaker: c.name.toUpperCase(),
    voiceType: c.voiceType,
    speed: c.archetype === "narrator" ? 0.96 : 1.0,
    pitch: 0,
  }));
  if (!voiceSettings.some((v) => v.speaker === "NARRATOR")) {
    voiceSettings.unshift({ speaker: "NARRATOR", voiceType: "friendly_narrator", speed: 0.96, pitch: 0 });
  }

  return {
    title: base.title,
    summary: `${visualDirection.animationMode} ${domain.domain.replace(/_/g, " ")} production plan (${scenes.length} shots, ${characters.filter((c) => c.archetype !== "narrator").length} unique on-screen character(s), ${environments.length} custom environments).`,
    moral: base.moral,
    visualDirection,
    resolvedStyle:
      params.animationMode === "2d"
        ? base.resolvedStyle
        : params.animationMode === "realistic_explainer"
          ? "cinematic"
          : resolvedDirection === "kids_3d" || resolvedDirection === "preschool_3d"
            ? "3d_kids"
            : "3d_animal",
    resolvedEngine: params.animationMode === "2d" ? "2d_scripted" : "generative_ai",
    characters,
    environments,
    scenes,
    voiceSettings,
    source: "local_dynamic",
    rawScript: params.input.trim(),
    notice:
      "Generated unique project-specific plan locally (₹0). Connect LLM_API_KEY + LLM_MODEL for full AI script analysis, and IMAGE_API_KEY / VIDEO_API_KEY / COMFYUI_BASE_URL (GPU) for true 3D rendered video clips.",
  };
}

export async function generateProductionPlan(params: {
  projectId: string;
  mode: CreationMode;
  input: string;
  animationMode: AnimationMode;
  threeDDirection: ThreeDDirection;
  creativeDirection?: string;
  visualStyle: VisualStyle;
  language: LanguageCode;
  aspectRatio: AspectRatio;
  targetDurationSec?: number;
  quality: QualityPreset;
  requestedEngine: AnimationEngine;
  reusedCharacters?: ProjectCharacter[];
  referenceVideo?: ReferenceVideoInfo | null;
}): Promise<ProductionPlanResult> {
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;

  if (!apiKey || !model) {
    return buildDynamicLocalPlan(params);
  }

  const reusedBlock = params.reusedCharacters?.length
    ? `EXPLICITLY REUSE THESE EXISTING PROJECT CHARACTERS (preserve their names, appearance, and clothing):\n${params.reusedCharacters
        .map((c) => `- ${c.name} (${c.id}): ${c.appearance}`)
        .join("\n")}`
    : "CREATE 100% FRESH, ORIGINAL, SCRIPT-SPECIFIC CHARACTERS. Do NOT insert generic kids, lions, birds, or talking trees unless the script calls for them. If the script is a scientific visualization without talking characters, return an empty characters array []. Do NOT use copyrighted characters.";

  const refBlock = params.referenceVideo?.visionAnalysis
    ? `Optional reference video guidance (strength: ${params.referenceVideo.strength}): ${JSON.stringify(params.referenceVideo.visionAnalysis)}`
    : "";

  const modeDesc =
    params.animationMode === "2d"
      ? "2D illustrated animation"
      : params.animationMode === "realistic_explainer"
        ? "Realistic 3D scientific/educational visualization"
        : `Genuine 3D Cinematic Animation (${THREE_D_DIRECTION_LABELS[params.threeDDirection]}) — sculpted 3D geometry, PBR materials, soft shadows, depth of field, varied camera moves, NO flat 2D/cutout look`;

  const languageRules =
    params.language === "telugu"
      ? "STRICT LANGUAGE RULE (TELUGU ONLY): Write project_title, summary, moral, and EVERY SINGLE scene's dialogue and narration strictly in fluent, natural Telugu script (తెలుగు). Do NOT leave ANY scene in English! If a scene in the input only has visual directions, invent a short matching spoken narration line in Telugu. Keep technical fields (image_prompt, animation_prompt, negative_prompt, shot_type, camera, lighting, action) in English so 3D image/video models render accurately."
      : params.language === "english_telugu"
        ? "STRICT LANGUAGE RULE (CONSISTENT BILINGUAL): Use the SAME pattern on EVERY SINGLE scene — write each scene's narration/dialogue with English first followed by the Telugu translation in parentheses, e.g. 'Trees pull water up through their roots. (చెట్లు తమ వేర్ల ద్వారా నీటిని పైకి లాగుతాయి.)'. NEVER write Scene 1 in Telugu only and Scene 2 in English only! Keep image_prompt, animation_prompt, and negative_prompt in English."
        : "STRICT LANGUAGE RULE (ENGLISH ONLY): Write project_title, summary, moral, and EVERY SINGLE scene's dialogue and narration strictly in clear, natural English. Never leave narration empty if there is no character dialogue.";

  const systemPrompt = `You are a senior animation director building a UNIQUE per-project production plan for Pixel Paradise AI Studio (project_id=${params.projectId}).
Animation mode: ${modeDesc}.
Language: ${params.language}. Aspect ratio: ${params.aspectRatio}. Target duration: ${params.targetDurationSec ? `${params.targetDurationSec}s` : "auto from script"}.
${languageRules}
Optional creative direction: ${params.creativeDirection || "none"}.
${reusedBlock}
${refBlock}

Rules:
- Vary camera angles and shot types across every scene (establishing, wide, medium, close-up, over-the-shoulder, low-angle, high-angle, tracking, push-in, pan, reveal).
- Design unique environments, architecture, materials, color palette, weather, and lighting specifically for THIS script.
- Keep characters visually consistent across all scenes within THIS project using consistency_reference.
- Never repeat generic park/classroom/bedroom backgrounds unless the script takes place there.
- Every scene MUST include spoken dialogue OR narration in the selected language (never leave narration/dialogue empty and never copy visual stage directions like "Show an underground cutaway..." into narration).
- Return ONLY valid JSON matching the exact schema requested.`;

  const userPrompt = `Analyze this script/topic and return ONLY valid JSON matching this EXACT nested structure (no extra wrapper, no markdown):
{
  "project_title": "string (short title)",
  "summary": "string",
  "moral": "string",
  "visual_direction": {
    "animation_mode": "${params.animationMode === "2d" ? "2D" : params.animationMode === "realistic_explainer" ? "Realistic" : "3D"}",
    "style": "string describing visual style in detail",
    "color_palette": ["#hex1", "#hex2", "#hex3", "#hex4"],
    "lighting": "string",
    "material_direction": "string",
    "atmosphere": "string",
    "depth_and_composition": "string"
  },
  "characters": [
    {
      "internal_id": "char_01",
      "name": "string",
      "narrative_role": "string",
      "species_or_type": "string",
      "age_hint": "string",
      "proportions": "string",
      "facial_structure": "string",
      "eyes": "string",
      "hair_or_surface": "string",
      "clothing_and_accessories": "string",
      "distinguishing_features": "string",
      "visual_description": "detailed visual description",
      "personality": "string",
      "voice_direction": "string",
      "voice_type": "cute_child | funny_energetic | friendly_narrator | deep_funny | soft_gentle",
      "movement_direction": "string",
      "consistency_reference": "string",
      "primary_color": "#hex",
      "accent_color": "#hex"
    }
  ],
  "environments": [
    {
      "internal_id": "env_01",
      "name": "string",
      "description": "string",
      "architecture_or_terrain": "string",
      "colors_and_materials": "string",
      "weather": "string",
      "time_of_day": "string",
      "lighting": "string",
      "atmosphere": "string"
    }
  ],
  "scenes": [
    {
      "scene_id": "scene_01",
      "title": "string",
      "duration_seconds": 5,
      "environment_id": "env_01",
      "characters": ["char_01"],
      "action": "string",
      "expression": "string",
      "gesture": "string",
      "dialogue": "string (empty if narrator only)",
      "speaker": "CHARACTER NAME or NARRATOR",
      "narration": "string",
      "shot_type": "establishing wide shot | medium tracking shot | close-up | low-angle | over-the-shoulder | high-angle",
      "camera": "string camera move",
      "lighting": "string",
      "animation_prompt": "detailed shot prompt with 3D geometry, motion, lighting, and continuity",
      "image_prompt": "detailed still frame prompt",
      "continuity_notes": "string",
      "negative_prompt": "string"
    }
  ]
}

Keep dialogue wording faithful to the script. Match duration_seconds between 3 and 12. Always keep characters and scenes ${SAFE_PROMPT_SUFFIX} (zero nudity, zero sexually explicit or revealing content).

SCRIPT:
${params.input}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  let lastError = "LLM returned an empty response";

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] },
          safetySettings: GEMINI_SAFETY_SETTINGS,
          generationConfig: {
            responseMimeType: "application/json",
            temperature: attempt === 0 ? 0.75 : 0.35,
            maxOutputTokens: 8192,
          },
        }),
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        lastError = `Gemini HTTP ${res.status}: ${errBody.slice(0, 180)}`;
        if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 404) break;
        continue;
      }
      const payload = await res.json();
      const rawText: string | undefined = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        const blockReason = payload?.promptFeedback?.blockReason || payload?.candidates?.[0]?.finishReason;
        lastError = blockReason ? `Gemini returned no text (${blockReason})` : "Gemini returned empty text";
        continue;
      }
      const cleaned = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "");
      const parsedJson = JSON.parse(cleaned);
      const validated = llmProductionPlanSchema.safeParse(parsedJson);
      if (!validated.success) {
        const firstIssue = validated.error.issues[0];
        lastError = `Schema mismatch at ${firstIssue?.path?.join(".") || "root"}: ${firstIssue?.message || "invalid JSON"}`;
        continue;
      }

      const plan = validated.data;
      const characters: ProjectCharacter[] = plan.characters.map((c, idx) => {
        const seed = uniqueProjectSeed(params.projectId, `${c.internal_id}-${idx}`);
        return {
          id: c.internal_id || `char_${String(idx + 1).padStart(2, "0")}`,
          name: c.name,
          narrativeRole: c.narrative_role,
          species: c.species_or_type,
          ageHint: c.age_hint,
          proportions: c.proportions,
          facialStructure: c.facial_structure,
          eyes: c.eyes,
          hairOrSurface: c.hair_or_surface,
          clothing: c.clothing_and_accessories,
          distinguishingFeatures: c.distinguishing_features,
          movementDirection: c.movement_direction,
          consistencyReference: c.consistency_reference || `project=${params.projectId}; seed=${seed}`,
          archetype: "original_fictional",
          description: c.visual_description,
          appearance: c.visual_description,
          colors: `${c.primary_color}, ${c.accent_color}`,
          personality: c.personality,
          voiceType: c.voice_type,
          voiceDescription: c.voice_direction,
          referencePrompt: `Full-body 3D turnaround reference, ${c.visual_description}, ${plan.visual_direction.style}, ${plan.visual_direction.material_direction}`,
          seed,
          primaryColor: c.primary_color,
          accentColor: c.accent_color,
        };
      });

      const environments: ProjectEnvironment[] = plan.environments.map((e) => ({
        id: e.internal_id,
        name: e.name,
        description: e.description,
        architectureOrTerrain: e.architecture_or_terrain,
        colorsAndMaterials: e.colors_and_materials,
        weather: e.weather,
        timeOfDay: e.time_of_day,
        lighting: e.lighting,
        atmosphere: e.atmosphere,
      }));

      const scenes: Scene[] = plan.scenes.map((s, idx) => {
        const env = environments.find((e) => e.id === s.environment_id) || environments[0];
        const text = s.dialogue || s.narration || s.action;
        return {
          id: s.scene_id || `scene_${String(idx + 1).padStart(2, "0")}`,
          position: idx,
          title: s.title || `Scene ${idx + 1} — ${s.shot_type}`,
          description: s.action,
          action: s.action,
          background: `${env.name} — ${env.description}`,
          environmentId: env.id,
          shotType: s.shot_type,
          cameraDirection: s.camera,
          lighting: s.lighting,
          continuityNotes: s.continuity_notes,
          sfxSuggestion: "",
          durationSec: s.duration_seconds,
          expression: s.expression,
          expressions: [s.expression],
          gestures: [s.gesture],
          narration: s.narration,
          subtitleText: text,
          transition: idx === 0 ? "cut" : "fade",
          engine: params.animationMode === "2d" ? "2d_scripted" : "generative_ai",
          characterIds: s.characters,
          imagePrompt: s.image_prompt || `${plan.visual_direction.style}. ${s.shot_type}. ${s.action}. ${env.description}. ${s.lighting}`,
          animationPrompt: s.animation_prompt,
          negativePrompt: s.negative_prompt || ANTI_2D_3D_NEGATIVE,
          approved: false,
          musicVolume: 0.22,
          sfxVolume: 0.5,
          sfxStartSec: 0,
          dialogues: [{ id: `dlg-${idx}-0`, speaker: (s.speaker || "NARRATOR").toUpperCase(), text }],
        };
      });

      const voiceSettings: VoiceSetting[] = characters.map((c) => ({
        speaker: c.name.toUpperCase(),
        voiceType: c.voiceType,
        speed: 1.0,
        pitch: 0,
      }));
      if (!voiceSettings.some((v) => v.speaker === "NARRATOR")) {
        voiceSettings.unshift({ speaker: "NARRATOR", voiceType: "friendly_narrator", speed: 0.96, pitch: 0 });
      }

      return {
        title: plan.project_title,
        summary: plan.summary || `AI-directed ${plan.visual_direction.style} plan across ${scenes.length} unique shots.`,
        moral: plan.moral,
        visualDirection: {
          animationMode: plan.visual_direction.animation_mode,
          style: plan.visual_direction.style,
          directionKey: params.threeDDirection,
          domain: "llm_custom",
          colorPalette: plan.visual_direction.color_palette,
          lighting: plan.visual_direction.lighting,
          materialDirection: plan.visual_direction.material_direction,
          atmosphere: plan.visual_direction.atmosphere,
          depthAndComposition: plan.visual_direction.depth_and_composition,
          creativeDirection: params.creativeDirection || undefined,
        },
        resolvedStyle: params.animationMode === "2d" ? "2d_educational" : "3d_kids",
        resolvedEngine: params.animationMode === "2d" ? "2d_scripted" : "generative_ai",
        characters,
        environments,
        scenes,
        voiceSettings,
        source: "llm",
        rawScript: params.input.trim(),
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : "LLM parsing error";
    }
  }

  return {
    ...buildDynamicLocalPlan(params),
    notice: `LLM fallback (${lastError}) — used local dynamic production planner instead.`,
  };
}

export function runProductionQC(project: Pick<Project, "aspectRatio" | "visualDirection" | "projectCharacters" | "scenes" | "animationMode">): QualityControlReport {
  const checks: QualityControlCheck[] = [];
  const scenes = project.scenes || [];
  const chars = project.projectCharacters || [];

  // 1. Scene order
  const orderOk = scenes.every((s, i) => s.position === i);
  checks.push({
    key: "scene_order",
    label: "Scene order",
    status: orderOk ? "pass" : "warning",
    detail: orderOk ? `${scenes.length} scene(s) ordered sequentially.` : "Some scene positions are out of order.",
  });

  // 2. Character continuity
  const missingRefs = chars.filter((c) => c.archetype !== "narrator" && !c.consistencyReference && !c.seed);
  checks.push({
    key: "character_continuity",
    label: "Character continuity",
    status: chars.length === 0 ? "pass" : missingRefs.length ? "warning" : "pass",
    detail:
      chars.length === 0
        ? "No on-screen characters required (pure visual/scientific plan)."
        : missingRefs.length
          ? `${missingRefs.length} character(s) missing consistency seed/reference.`
          : `${chars.length} project-scoped character record(s) carry unique seeds & consistency IDs.`,
  });

  // 3. Camera variety
  const uniqueShots = new Set(scenes.map((s) => s.shotType || s.cameraDirection)).size;
  checks.push({
    key: "camera_variety",
    label: "Cinematic camera variety",
    status: scenes.length <= 1 || uniqueShots >= Math.min(2, scenes.length) ? "pass" : "warning",
    detail: `${uniqueShots} distinct shot/camera angle(s) across ${scenes.length} scene(s).`,
  });

  // 4. Dialogue / narration & subtitles
  const missingText = scenes.filter((s) => !s.subtitleText && !s.narration && !s.dialogues.some((d) => d.text.trim()));
  checks.push({
    key: "subtitles_dialogue",
    label: "Dialogue, narration & subtitles",
    status: missingText.length ? "warning" : "pass",
    detail: missingText.length
      ? `${missingText.length} scene(s) missing spoken line or subtitle text.`
      : "Every scene has dialogue/narration and subtitle text.",
  });

  // 5. Visual style consistency
  const styleOk = Boolean(project.visualDirection?.style);
  checks.push({
    key: "style_consistency",
    label: "Visual style lock",
    status: styleOk ? "pass" : "warning",
    detail: styleOk ? `Locked to "${project.visualDirection?.directionKey}" for this project.` : "No project visual direction set.",
  });

  // 6. Media readiness (honest check — never fakes 3D clips!)
  const readyClips = scenes.filter((s) => s.videoUrl || s.lipsyncVideoUrl || s.imageUrl).length;
  const is3D = project.animationMode === "3d_cinematic" || project.animationMode === "realistic_explainer";
  checks.push({
    key: "media_clips",
    label: "Rendered clips / assets",
    status: readyClips === scenes.length && scenes.length > 0 ? "pass" : is3D ? "warning" : "pass",
    detail:
      readyClips === scenes.length && scenes.length > 0
        ? `All ${scenes.length} scene(s) have visual assets ready.`
        : is3D
          ? `${readyClips}/${scenes.length} scene(s) have generated/uploaded 3D media. Connect IMAGE/VIDEO API or ComfyUI GPU to render real 3D clips.`
          : `2D Scripted Canvas renders all ${scenes.length} scene(s) locally on CPU.`,
  });

  // 7. Aspect ratio
  checks.push({
    key: "aspect_ratio",
    label: "Aspect ratio",
    status: ["16:9", "9:16", "1:1"].includes(project.aspectRatio) ? "pass" : "fail",
    detail: `Configured for ${project.aspectRatio}.`,
  });

  const overall = checks.some((c) => c.status === "fail")
    ? "fail"
    : checks.some((c) => c.status === "warning")
      ? "warning"
      : "pass";

  return { checkedAt: new Date().toISOString(), overall, checks };
}

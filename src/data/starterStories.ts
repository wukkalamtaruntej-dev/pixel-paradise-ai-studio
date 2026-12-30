import type {
  AnimationMode,
  AspectRatio,
  CreationMode,
  LanguageCode,
  ThreeDDirection,
} from "@/types/studio";

export type StarterCategory = "all" | "stories" | "science" | "telugu";

export interface StoryCard {
  id: string;
  label: string;
  tag: string;
  category: Exclude<StarterCategory, "all">;
  image: string;
  mode: CreationMode;
  animMode: AnimationMode;
  direction: ThreeDDirection;
  lang: LanguageCode;
  aspect: AspectRatio;
  creative?: string;
  prompt: string;
}

export interface ScreeningReel {
  id: string;
  title: string;
  meta: string;
  duration: string;
  scenes: string;
  subtitle: string;
  poster: string;
  videoSrc: string;
  scriptPreview: string;
  storyId: string;
}

/**
 * 6 unique quick-start stories (grouped by tab, zero overlap with Screening Room reels).
 */
export const STARTER_STORIES: StoryCard[] = [
  {
    id: "dino",
    label: "Fern Valley Dino",
    tag: "Adventure 3D",
    category: "stories",
    image: "/orbs/dino.webp",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Prehistoric adventure through misty fern valleys",
    prompt:
      "Title: Dawn of the Fern Valley\n\nScene 1:\nA young sauropod dinosaur crosses towering tree ferns as golden mist rises.\nNarrator: Millions of years ago, gentle herds shaped ancient river valleys.",
  },
  {
    id: "cat",
    label: "Midnight Detective",
    tag: "Mystery 3D",
    category: "stories",
    image: "/orbs/cat.webp",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "stylized_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Playful night-time rooftop mystery",
    prompt:
      "At midnight, a cheeky ginger cat puts on tiny brass goggles and solves the mystery of the missing snack on a moonlit rooftop.",
  },
  {
    id: "body",
    label: "Inside Blood",
    tag: "Science 3D",
    category: "science",
    image: "/orbs/body.webp",
    mode: "description",
    animMode: "realistic_explainer",
    direction: "scientific_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Clean scientific visualization without talking characters",
    prompt:
      "Title: How Oxygen Travels in Blood\n\nScene 1:\nInside a glowing artery, red blood cells glide smoothly through pulsing plasma currents.\nNarrator: With every heartbeat, billions of red blood cells deliver fresh oxygen to your body.",
  },
  {
    id: "ocean",
    label: "Reef Guide",
    tag: "Ocean 3D",
    category: "science",
    image: "/orbs/ocean.webp",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "realistic_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Bioluminescent underwater reef adventure",
    prompt:
      "A wise sea turtle guides glowing lanternfish through a sunlit coral canyon down into a calm twilight reef.",
  },
  {
    id: "telugu",
    label: "చెట్ల రహస్యం (Diya)",
    tag: "Telugu Story",
    category: "telugu",
    image: "/orbs/telugu.webp",
    mode: "script",
    animMode: "3d_cinematic",
    direction: "auto",
    lang: "telugu",
    aspect: "9:16",
    prompt:
      "Title: చెట్ల రహస్యం\n\nScene 1:\nA glowing diya spirit floats through a twilight lane filled with festive lanterns.\nNarrator: చెట్లు నీటిని వేర్ల నుండి ఆకులకు ఎలా పంపిస్తాయో మీకు తెలుసా?\n\nScene 2:\nUnderground cutaway of roots pulling shimmering water droplets upward.\nNarrator: చెట్ల వేర్లు నేల నుండి నీటిని మరియు పోషకాలను పీల్చుకుని ఆకులకు పంపిస్తాయి.",
  },
  {
    id: "ancient",
    label: "Temple Chronicler",
    tag: "History 3D",
    category: "telugu",
    image: "/orbs/ancient.webp",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english_telugu",
    aspect: "16:9",
    creative: "Golden-hour historical wonder inside a carved sandstone temple",
    prompt:
      "A young chronicler holds a brass oil lamp inside an ancient sandstone temple library, revealing a carved star map on the ceiling.",
  },
];

/**
 * 4 dedicated Screening Room reels backed by real pre-rendered MP4s in /public/samples/.
 * Kept separate from STARTER_STORIES so nothing repeats between the Filmstrip and Screening Room.
 */
export const SCREENING_REELS: ScreeningReel[] = [
  {
    id: "reel-europa",
    title: "Europa Horizon",
    meta: "SCI-FI • 16:9",
    duration: "0:04",
    scenes: "SAMPLE CLIP",
    subtitle: "Beneath miles of frozen crust lies a hidden ocean.",
    poster: "/shows/europa.webp",
    videoSrc: "/samples/europa.mp4",
    scriptPreview:
      "Wide shot of an icy moon curving beneath a glowing planet. Narrator: Beneath miles of frozen crust lies a hidden ocean.",
    storyId: "dino",
  },
  {
    id: "reel-firefly",
    title: "Flicker's Light",
    meta: "3D STORY • 9:16",
    duration: "0:04",
    scenes: "SAMPLE CLIP",
    subtitle: "One tiny light guides a lost owl through the night.",
    poster: "/shows/firefly.webp",
    videoSrc: "/samples/firefly.mp4",
    scriptPreview:
      "A tiny glowing firefly hides behind a mossy leaf, then bravely lights the moonlit path home for a lost baby owl.",
    storyId: "cat",
  },
  {
    id: "reel-dragon",
    title: "Midnight Bakery",
    meta: "FANTASY • 9:16",
    duration: "0:04",
    scenes: "SAMPLE CLIP",
    subtitle: "Purple sparks, neon rain, and warm croissants.",
    poster: "/shows/dragon.webp",
    videoSrc: "/samples/dragon.mp4",
    scriptPreview:
      "A tiny crystal dragon hovers above a neon rooftop bakery in the rain and toasts croissants with purple sparkles.",
    storyId: "ancient",
  },
  {
    id: "reel-trees",
    title: "Secret Life of Trees",
    meta: "2D EXPLAINER • 9:16",
    duration: "0:04",
    scenes: "SAMPLE CLIP",
    subtitle: "An illustrated cutaway showing how roots lift water.",
    poster: "/shows/trees.webp",
    videoSrc: "/samples/trees.mp4",
    scriptPreview:
      "Show an animated cross-section of tree roots pulling shimmering water droplets upward through the trunk.",
    storyId: "telugu",
  },
];

export const HERO_DEMO_EXAMPLE = {
  script:
    "A tiny glowing firefly named Flicker hides behind a mossy leaf in a moonlit forest, then lights the path home for a lost baby owl.",
  videoSrc: "/samples/hero-demo.mp4",
  poster: "/shows/firefly.webp",
  caption: "Pre-rendered 4s motion preview (never generated on page load).",
};

export const TELUGU_VOICE_SAMPLES = [
  {
    id: "te-mohan",
    name: "Mohan (Telugu Narrator)",
    language: "తెలుగు • Male",
    text: "ఒక అందమైన అడవిలో చిన్ను అనే చిన్న కుందేలు నివసించేది.",
    translation: "In a beautiful forest lived a little rabbit named Chinnu.",
    audioSrc: "/samples/voices/telugu-narrator.mp3",
  },
  {
    id: "te-shruti",
    name: "Shruti (Telugu Storyteller)",
    language: "తెలుగు • Female",
    text: "చెట్ల వేర్లు నేల లోపల నుండి నీటిని ఆకులకు పంపిస్తాయి.",
    translation: "Tree roots pull water from inside the soil up to the leaves.",
    audioSrc: "/samples/voices/telugu-story.mp3",
  },
  {
    id: "en-andrew",
    name: "Andrew (English Narrator)",
    language: "English • Narrator",
    text: "Beneath miles of frozen crust lies a glowing hidden ocean.",
    translation: "Matched English storytelling sample.",
    audioSrc: "/samples/voices/english-narrator.mp3",
  },
];

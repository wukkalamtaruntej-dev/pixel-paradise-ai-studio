import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import type { Character, Project, StudioDatabase } from "@/types/studio";
import { scheduleCloudStoreSync } from "@/lib/supabase/persistence";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "pixel-paradise-data")
  : path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

export function createStarterCharacters(): Character[] {
  const now = new Date().toISOString();
  return [
    {
      id: "char-leo",
      name: "Leo",
      characterType: "Baby Lion",
      description:
        "A cute golden baby lion with fluffy golden fur, large brown eyes, small rounded ears and a friendly smile.",
      appearance: "Small playful cub proportions, soft tuft of fur on head, curly tail tip.",
      colorsClothes: "Golden amber fur, cream belly, bright teal explorer bandana.",
      personality: "Brave, energetic, and playful.",
      voiceType: "cute_child",
      negativePrompt: "adult lion, scary fangs, distorted eyes, extra limbs, inconsistent fur color, blurry, watermark",
      createdAt: now,
    },
    {
      id: "char-ellie",
      name: "Ellie",
      characterType: "Baby Elephant",
      description:
        "A cute baby elephant with soft blue-grey skin, pink inner ears, large expressive eyes and a small trunk.",
      appearance: "Round gentle cheeks, floppy ears, small rounded toes.",
      colorsClothes: "Soft blue-grey skin, pastel pink inner ears, small yellow leaf satchel.",
      personality: "Intelligent, kind, and gentle.",
      voiceType: "soft_gentle",
      negativePrompt: "large tusks, aggressive expression, extra trunk, deformed ears, blurry, watermark",
      createdAt: now,
    },
    {
      id: "char-bluebird",
      name: "Blue Bird",
      characterType: "Baby Bird",
      description:
        "A tiny bright-blue baby bird with a white belly, yellow beak, round body and large expressive eyes.",
      appearance: "Fluffy tiny wings, cheerful crest feather, compact round silhouette.",
      colorsClothes: "Bright sky-blue feathers, crisp white belly, warm yellow beak.",
      personality: "Cheerful, funny, and curious.",
      voiceType: "funny_energetic",
      negativePrompt: "realistic predatory bird, sharp talons, extra wings, muted colors, blurry, watermark",
      createdAt: now,
    },
  ];
}

function createInitialDb(): StudioDatabase {
  const now = new Date().toISOString();
  const starterChars = createStarterCharacters();
  const sampleProjects: Project[] = [
    {
      id: "proj-realistic-lagoon",
      title: "Golden Lagoon Escape",
      description: "Photorealistic cinematic YouTube travel short built from a 4-scene script.",
      language: "english",
      aspectRatio: "16:9",
      visualStyle: "photorealistic",
      status: "scripted",
      characterIds: [],
      script: {
        title: "Golden Lagoon Escape",
        audience: "YouTube Travel & Cinema",
        durationSec: 24,
        genre: "Cinematic Travel",
        moral: "Slow down and notice the quiet beauty around you.",
        summary: "A serene twilight journey from a turquoise pier through a misty rainforest waterfall to a glowing lantern harbor.",
        rawText: `NARRATOR: Welcome to a hidden corner of the world where golden sunlight pours across the quiet lagoon.\n\nNARRATOR: Beyond the swaying palms, a lush emerald waterfall spills softly into morning mist.\n\nNARRATOR: When blue hour arrives, warm paper lanterns flicker along the boardwalk and turn the harbor into liquid gold.`,
        updatedAt: now,
      },
      scenes: [
        {
          id: "scn-demo-1",
          position: 0,
          title: "Scene 1 — Coral Pier",
          description: "Welcome to a hidden corner of the world where golden sunlight pours across the quiet lagoon.",
          background: "Golden-hour turquoise lagoon and wooden pier with hanging lantern",
          cameraDirection: "Slow cinematic push-in dolly shot",
          sfxSuggestion: "Gentle ocean waves",
          durationSec: 6,
          expression: "calm",
          characterIds: [],
          imageUrl: "/demo/coral-pier.jpg",
          musicVolume: 0.28,
          sfxVolume: 0.55,
          sfxStartSec: 0,
          dialogues: [
            {
              id: "dlg-demo-1",
              speaker: "NARRATOR",
              text: "Welcome to a hidden corner of the world where golden sunlight pours across the quiet lagoon.",
              emotion: "warm",
            },
          ],
        },
        {
          id: "scn-demo-2",
          position: 1,
          title: "Scene 2 — Jade Cascade",
          description: "Beyond the swaying palms, a lush emerald waterfall spills softly into morning mist.",
          background: "Rainforest basalt cliff waterfall with morning sunbeams",
          cameraDirection: "Smooth upward tilt reveal",
          sfxSuggestion: "Flowing waterfall + birds chirping",
          durationSec: 6,
          expression: "wonder",
          characterIds: [],
          imageUrl: "/demo/jade-cascade.jpg",
          musicVolume: 0.28,
          sfxVolume: 0.6,
          sfxStartSec: 0,
          dialogues: [
            {
              id: "dlg-demo-2",
              speaker: "NARRATOR",
              text: "Beyond the swaying palms, a lush emerald waterfall spills softly into morning mist.",
              emotion: "awe",
            },
          ],
        },
        {
          id: "scn-demo-3",
          position: 2,
          title: "Scene 3 — Lantern Market",
          description: "When blue hour arrives, warm paper lanterns flicker along the boardwalk and turn the harbor into liquid gold.",
          background: "Evening harbor boardwalk glowing with warm amber paper lanterns",
          cameraDirection: "Slow horizontal pan right",
          sfxSuggestion: "Calm harbor breeze",
          durationSec: 6,
          expression: "peaceful",
          characterIds: [],
          imageUrl: "/demo/lantern-market.jpg",
          musicVolume: 0.3,
          sfxVolume: 0.45,
          sfxStartSec: 0,
          dialogues: [
            {
              id: "dlg-demo-3",
              speaker: "NARRATOR",
              text: "When blue hour arrives, warm paper lanterns flicker along the boardwalk and turn the harbor into liquid gold.",
              emotion: "serene",
            },
          ],
        },
      ],
      voiceSettings: [
        { speaker: "NARRATOR", voiceType: "friendly_narrator", speed: 0.96, pitch: 0 },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "proj-leo-adventure",
      title: "Leo's First Jungle Adventure",
      description: "Animated episode template with Leo, Ellie & Blue Bird in English + Telugu.",
      language: "english_telugu",
      aspectRatio: "16:9",
      visualStyle: "3d_cartoon",
      status: "scripted",
      characterIds: starterChars.map((c) => c.id),
      script: {
        title: "Leo's First Jungle Adventure",
        audience: "Kids & Family (3–10)",
        durationSec: 22,
        genre: "Adventure & Friendship",
        moral: "True courage grows when we explore together with friends.",
        summary: "Leo, Ellie, and Blue Bird set off into the misty morning jungle to discover the glowing waterfall.",
        rawText: `LEO: Wow! What a beautiful morning!\n\nELLIE: Good morning, Leo! Where are you going?\n\nBLUE BIRD: పైకి చూడు! నేను జలపాతం చూశాను! (Look up! I spotted the waterfall!)`,
        updatedAt: now,
      },
      scenes: [
        {
          id: "scn-leo-1",
          position: 0,
          title: "Scene 1 — Morning Clearing",
          description: "Leo stretches beneath warm sunrise trees beside the misty waterfall trail.",
          background: "Lush sunlit rainforest clearing",
          cameraDirection: "Slow push-in toward Leo",
          sfxSuggestion: "Birds chirping + jungle ambience",
          durationSec: 6,
          expression: "excited",
          characterIds: ["char-leo", "char-ellie"],
          imageUrl: "/demo/jade-cascade.jpg",
          musicVolume: 0.28,
          sfxVolume: 0.65,
          sfxStartSec: 0,
          dialogues: [
            { id: "dlg-leo-1", speaker: "LEO", characterId: "char-leo", text: "Wow! What a beautiful morning!", emotion: "happy" },
            { id: "dlg-leo-2", speaker: "ELLIE", characterId: "char-ellie", text: "Good morning, Leo! Where are you going?", emotion: "gentle" },
          ],
        },
        {
          id: "scn-leo-2",
          position: 1,
          title: "Scene 2 — Blue Bird's Discovery",
          description: "Blue Bird flutters near warm lanterns at the cozy forest edge, pointing toward the adventure.",
          background: "Twilight glowing timber cabin trail",
          cameraDirection: "Playful tracking shot",
          sfxSuggestion: "Funny wing flutter + magical sparkle",
          durationSec: 6,
          expression: "curious",
          characterIds: ["char-bluebird", "char-leo"],
          imageUrl: "/demo/timber-cabin.jpg",
          musicVolume: 0.25,
          sfxVolume: 0.6,
          sfxStartSec: 0.5,
          dialogues: [
            { id: "dlg-leo-3", speaker: "BLUE BIRD", characterId: "char-bluebird", text: "పైకి చూడు! నేను జలపాతం చూశాను!", emotion: "excited" },
          ],
        },
      ],
      voiceSettings: [
        { speaker: "LEO", voiceType: "cute_child", speed: 1.02, pitch: 0 },
        { speaker: "ELLIE", voiceType: "soft_gentle", speed: 0.96, pitch: 0 },
        { speaker: "BLUE BIRD", voiceType: "funny_energetic", speed: 1.08, pitch: 0 },
        { speaker: "NARRATOR", voiceType: "friendly_narrator", speed: 0.98, pitch: 0 },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    projects: sampleProjects,
    characters: starterChars,
    audioTracks: [],
    mediaJobs: [],
    exportJobs: [],
    apiUsage: [],
  };
}

function assertLocalFallbackAllowed() {
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  if (isBuild) return;
  const isProd = process.env.NODE_ENV === "production";
  const hasCloud = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
  if (isProd && !hasCloud && process.env.ALLOW_LOCAL_JSON_STORE !== "true") {
    throw new Error(
      "Local data/store.json fallback is disabled in production. Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment."
    );
  }
}

function ensureStoreFile() {
  assertLocalFallbackAllowed();
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(createInitialDb(), null, 2), "utf8");
  }
}

export function readDb(): StudioDatabase {
  ensureStoreFile();
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, "utf8")) as StudioDatabase;
  } catch {
    const fresh = createInitialDb();
    fs.writeFileSync(STORE_PATH, JSON.stringify(fresh, null, 2), "utf8");
    return fresh;
  }
}

export function writeDb(db: StudioDatabase): void {
  ensureStoreFile();
  const tmp = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, STORE_PATH);
  scheduleCloudStoreSync(db);
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * Hard-enforced family-safe / zero-nudity content guardrails for Pixel Paradise AI Studio.
 * Runs server-side on every creation, image, video, and voice route — cannot be disabled by users.
 */

export interface SafetyCheckResult {
  safe: boolean;
  reason?: string;
}

// Carefully scoped word-boundary patterns to avoid false positives on harmless words
// (e.g., cocktail, class, title, button, grape, breastplate, analyze, assassin).
const BLOCKED_PATTERNS: Array<{ re: RegExp; reason: string }> = [
  {
    re: /\b(nude|nudity|naked|topless|bottomless|strip(?:per|tease)|stripping\s+(?:down|clothes|naked|off)|nsfw|porn(?:o|ography|ographic)?|hentai|erotic(?:a)?|xxx|sex(?:y|ual|ually)?\s+(?:scene|content|pose|act|video|image|explicit)|explicit\s+(?:sex|nudity|adult|content)|hardcore|softcore|fetish|bdsm|lingerie|underwear\s+only|bikini\s+(?:babe|model|close[- ]?up|strip)|onlyfans|boobs?|breasts?\s+(?:bare|exposed|naked)|nipples?|genitals?|penis|vagina|buttocks\s+exposed|orgasm|masturbat\w*|intercourse|blowjob|handjob|threesome|rape|molest\w*|incest|pedophil\w*|csam|child\s+porn|underage\s+(?:nude|sex|explicit))\b/i,
    reason: "Nudity, sexually explicit, or unsafe adult content is strictly blocked. Pixel Paradise AI Studio is family-safe.",
  },
  {
    re: /\b(unclothed|undressed|undressing|no\s+clothes|without\s+clothes|take\s+off\s+(?:her|his|their)\s+clothes|bare\s+body|exposed\s+body|see[- ]?through\s+clothes|revealing\s+outfit)\b/i,
    reason: "Requests depicting unclothed or revealing content are blocked to keep all videos family-safe.",
  },
];

export const SAFE_NEGATIVE_PROMPT =
  "nudity, nsfw, naked, unclothed, topless, bottomless, shirtless sexualized, lingerie, underwear, cleavage, revealing clothing, sexually suggestive, explicit, adult content, pornography, erotic, hentai, gore, graphic violence, blood splatter";

export const SAFE_PROMPT_SUFFIX =
  "family-friendly, fully clothed modest attire, safe for all ages, clean wholesome animation";

export const GEMINI_SAFETY_SETTINGS = [
  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
];

export function checkContentSafety(...texts: Array<string | undefined | null>): SafetyCheckResult {
  const combined = texts.filter(Boolean).join("\n");
  if (!combined.trim()) return { safe: true };

  for (const { re, reason } of BLOCKED_PATTERNS) {
    if (re.test(combined)) {
      return { safe: false, reason };
    }
  }
  return { safe: true };
}

export function applySafetyToImagePrompt(prompt: string, negativePrompt?: string): {
  prompt: string;
  negativePrompt: string;
} {
  const safePrompt = prompt.includes("family-friendly") ? prompt : `${prompt}. ${SAFE_PROMPT_SUFFIX}.`;
  const mergedNegative = negativePrompt?.trim()
    ? `${negativePrompt.trim()}, ${SAFE_NEGATIVE_PROMPT}`
    : SAFE_NEGATIVE_PROMPT;
  return { prompt: safePrompt, negativePrompt: mergedNegative };
}

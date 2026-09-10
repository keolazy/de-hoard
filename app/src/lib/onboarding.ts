export const DEFAULT_AUTH_REDIRECT = "/digest";

export const ONBOARDING_TAG_IDS = [
  "side-business",
  "health-fitness",
  "creative-project",
  "learning-skill",
  "home-life",
] as const;

export type OnboardingTagId = (typeof ONBOARDING_TAG_IDS)[number];

export function parseOnboardingTags(value: unknown): OnboardingTagId[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  const seen = new Set<OnboardingTagId>();

  for (const item of raw) {
    const tag = String(item).trim();
    if (ONBOARDING_TAG_IDS.includes(tag as OnboardingTagId)) {
      seen.add(tag as OnboardingTagId);
    }
  }

  return [...seen];
}

export function safeAuthRedirect(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return DEFAULT_AUTH_REDIRECT;
  }

  return value;
}

export function normalizeEmailOtpType(value: unknown) {
  if (value === "magiclink" || value === "email") return "email";
  if (value === "signup") return "signup";
  if (value === "recovery") return "recovery";
  if (value === "email_change") return "email_change";
  return null;
}

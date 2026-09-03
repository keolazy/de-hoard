// Fake data shaped exactly like docs/schema.sql, so swapping this module
// for real Supabase queries later is a find-and-replace, not a rewrite.

export type IntentTagId =
  | "side-business"
  | "health-fitness"
  | "creative-project"
  | "learning-skill"
  | "home-life";

export type NextActionType =
  | "consume"
  | "create"
  | "share"
  | "decide"
  | "reflect";

export type ActionStatus = "pending" | "done" | "snoozed" | "archived";

export interface IntentTag {
  id: IntentTagId;
  label: string;
  color: string;
  emoji: string;
}

// Mirrors the seed rows in docs/schema.sql -- also the 5 onboarding
// questionnaire options (see docs/build-plan.md).
export const INTENT_TAGS: IntentTag[] = [
  { id: "side-business", label: "Side hustle & business ideas", color: "var(--teal)", emoji: "💼" },
  { id: "health-fitness", label: "Health & fitness", color: "#3F7A75", emoji: "🏋️" },
  { id: "creative-project", label: "Creative projects", color: "var(--coral)", emoji: "🎨" },
  { id: "learning-skill", label: "Learning something new", color: "#A3651F", emoji: "📚" },
  { id: "home-life", label: "Home & life admin", color: "#7A6BA8", emoji: "🏠" },
];

export function tagById(id: IntentTagId): IntentTag {
  return INTENT_TAGS.find((t) => t.id === id)!;
}

export interface Save {
  id: string;
  source_platform: "tiktok" | "instagram";
  source_url: string | null;
  intent_tag_id: IntentTagId;
  summary: string;
  next_action: string;
  next_action_type: NextActionType;
  action_status: ActionStatus;
  is_starter: boolean;
  created_at: string;
}

// A believable mixed queue: a couple of starter cards (as if the user just
// finished onboarding and picked side-business + creative-project), plus a
// few "real" saves in different states, so every screen has something to
// show without a live backend.
export const MOCK_SAVES: Save[] = [
  {
    id: "s1",
    source_platform: "tiktok",
    source_url: null,
    intent_tag_id: "side-business",
    summary: "Starter card -- a nudge to get the first real save into your queue.",
    next_action: "Share one TikTok or IG post you've been meaning to get to -- that's the whole habit.",
    next_action_type: "create",
    action_status: "pending",
    is_starter: true,
    created_at: "2026-09-01T09:00:00Z",
  },
  {
    id: "s2",
    source_platform: "instagram",
    source_url: null,
    intent_tag_id: "creative-project",
    summary: "Starter card -- a low-stakes first step for a creative idea you're sitting on.",
    next_action: "Open a blank note and write down the one creative idea you keep saving posts about.",
    next_action_type: "reflect",
    action_status: "pending",
    is_starter: true,
    created_at: "2026-09-01T09:00:01Z",
  },
  {
    id: "s3",
    source_platform: "tiktok",
    source_url: "https://www.tiktok.com/@example/video/1",
    intent_tag_id: "side-business",
    summary: "A breakdown of pricing a first Etsy digital product between $9-19, with a simple 3-tier structure.",
    next_action: "Sketch 3 price tiers for your idea on paper -- no research first, just a guess.",
    next_action_type: "decide",
    action_status: "pending",
    is_starter: false,
    created_at: "2026-09-02T14:22:00Z",
  },
  {
    id: "s4",
    source_platform: "instagram",
    source_url: "https://www.instagram.com/reel/example2",
    intent_tag_id: "health-fitness",
    summary: "A 12-minute apartment-friendly mobility routine, no equipment.",
    next_action: "Do just the first 3 minutes of the routine right now -- stop there if that's all you've got.",
    next_action_type: "create",
    action_status: "pending",
    is_starter: false,
    created_at: "2026-09-02T18:05:00Z",
  },
  {
    id: "s5",
    source_platform: "tiktok",
    source_url: "https://www.tiktok.com/@example/video/3",
    intent_tag_id: "learning-skill",
    summary: "A beginner's explainer on reading a candlestick chart -- 90 seconds, no jargon.",
    next_action: "Watch it again and pause on the one candlestick pattern you didn't recognize.",
    next_action_type: "consume",
    action_status: "snoozed",
    is_starter: false,
    created_at: "2026-08-30T11:10:00Z",
  },
  {
    id: "s6",
    source_platform: "instagram",
    source_url: "https://www.instagram.com/reel/example4",
    intent_tag_id: "home-life",
    summary: "A rundown of the 'one-touch rule' for mail and clutter.",
    next_action: "Sort today's mail once, right now, into keep / recycle / act-on piles.",
    next_action_type: "decide",
    action_status: "done",
    is_starter: false,
    created_at: "2026-08-29T08:40:00Z",
  },
];

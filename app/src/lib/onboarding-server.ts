import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { OnboardingTagId, parseOnboardingTags } from "@/lib/onboarding";

export const ONBOARDING_COOKIE = "dehoard_onboarding_tags";

export function encodeOnboardingCookie(tags: OnboardingTagId[]) {
  return tags.join(",");
}

export async function setOnboardingCookie(tags: OnboardingTagId[]) {
  const cookieStore = await cookies();
  cookieStore.set(ONBOARDING_COOKIE, encodeOnboardingCookie(tags), {
    httpOnly: true,
    maxAge: 60 * 15,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearOnboardingCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(ONBOARDING_COOKIE);
}

export async function finalizeOnboardingFromCookie(userId: string) {
  const cookieStore = await cookies();
  const tags = parseOnboardingTags(cookieStore.get(ONBOARDING_COOKIE)?.value);

  if (tags.length === 0) {
    return;
  }

  const supabase = await createClient();
  await supabase.auth.updateUser({ data: { top_intent_tags: tags } });

  const admin = createAdminClient();
  const { count: existingCount } = await admin
    .from("saves")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if ((existingCount ?? 0) > 0) {
    await clearOnboardingCookie();
    return;
  }

  const { data: starterCards, error } = await admin
    .from("starter_cards")
    .select("intent_tag_id, next_action, next_action_type")
    .in("intent_tag_id", tags)
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const firstCardByTag = new Map<
    OnboardingTagId,
    NonNullable<typeof starterCards>[number]
  >();

  for (const card of starterCards ?? []) {
    const tag = parseOnboardingTags(card.intent_tag_id)[0];
    if (tag && !firstCardByTag.has(tag)) {
      firstCardByTag.set(tag, card);
    }
  }

  const rows = tags
    .map((tag) => firstCardByTag.get(tag))
    .filter((card): card is NonNullable<typeof starterCards>[number] => Boolean(card))
    .map((card) => ({
      user_id: userId,
      source_platform: "tiktok",
      source_url: null,
      raw_text: null,
      status: "ready",
      intent_tag_id: card.intent_tag_id,
      summary: "Starter card based on what you said is piling up.",
      next_action: card.next_action,
      next_action_type: card.next_action_type,
      action_status: "pending",
      is_starter: true,
      processed_at: new Date().toISOString(),
    }));

  if (rows.length > 0) {
    const { error: insertError } = await admin.from("saves").insert(rows);
    if (insertError) {
      throw new Error(insertError.message);
    }
  }

  await clearOnboardingCookie();
}

// Day 3 (docs/tasks.md): the AI pipeline. Takes a `saves.id` that's already
// been inserted (status='processing'), fetches what we can about the post,
// asks Claude to turn it into {summary, intent_tag_id, next_action,
// next_action_type}, and writes the result back. Flips status to 'ready' on
// success, 'error' on failure -- it should never leave a row stuck processing.
import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Matches intent_tags seed rows in docs/schema.sql -- keep in sync if the
// tag list changes.
const INTENT_TAGS = [
  "side-business",
  "health-fitness",
  "creative-project",
  "learning-skill",
  "home-life",
] as const;

const ACTION_TYPES = [
  "consume",
  "create",
  "share",
  "decide",
  "reflect",
] as const;

const SYSTEM_PROMPT = `You turn a saved TikTok/Instagram post into one small, doable next
step for someone with ADHD who saved it and never came back to it.

Rules:
- next_action must be completable in 10-20 minutes. Break bigger ideas down to
  a first step, not the whole project.
- No shame language, no "you should have already..." framing.
- next_action_type is whichever of consume/create/share/decide/reflect best
  matches the action itself.
- intent_tag_id must be exactly one of: ${INTENT_TAGS.join(", ")}.
- Respond with ONLY a JSON object: {"summary": string, "intent_tag_id": string,
  "next_action": string, "next_action_type": string}. No other text.`;

// Best-effort caption fetch via each platform's public oEmbed endpoint. No
// auth required, no scraping. Returns null if it fails -- the caller falls
// back to whatever raw_text the user already provided (e.g. pasted caption).
async function fetchOEmbedCaption(
  url: string,
  platform: "tiktok" | "instagram"
): Promise<string | null> {
  try {
    const endpoint =
      platform === "tiktok"
        ? `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`
        : `https://api.instagram.com/oembed?url=${encodeURIComponent(url)}`;
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = await res.json();
    return data.title ?? null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const { save_id } = await req.json();
  if (!save_id) {
    return NextResponse.json({ error: "save_id required" }, { status: 400 });
  }

  const userClient = await createClient();
  const { data } = await userClient.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId) {
    return NextResponse.json({ error: "Sign in before processing a save." }, { status: 401 });
  }

  const supabase = createAdminClient();

  const { data: save, error: fetchError } = await supabase
    .from("saves")
    .select("id, source_platform, source_url, raw_text")
    .eq("id", save_id)
    .eq("user_id", userId)
    .single();

  if (fetchError || !save) {
    return NextResponse.json({ error: "save not found" }, { status: 404 });
  }

  try {
    let text = save.raw_text;
    if (!text && save.source_url) {
      text = await fetchOEmbedCaption(
        save.source_url,
        save.source_platform as "tiktok" | "instagram"
      );
    }
    if (!text) {
      throw new Error("no caption/text available to summarize");
    }

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: text }],
    });

    const raw = message.content[0].type === "text" ? message.content[0].text : "";
    const parsed = JSON.parse(raw);

    if (!INTENT_TAGS.includes(parsed.intent_tag_id)) {
      throw new Error(`unexpected intent_tag_id: ${parsed.intent_tag_id}`);
    }
    if (!ACTION_TYPES.includes(parsed.next_action_type)) {
      throw new Error(`unexpected next_action_type: ${parsed.next_action_type}`);
    }

    await supabase
      .from("saves")
      .update({
        raw_text: text,
        summary: parsed.summary,
        intent_tag_id: parsed.intent_tag_id,
        next_action: parsed.next_action,
        next_action_type: parsed.next_action_type,
        status: "ready",
        processed_at: new Date().toISOString(),
      })
      .eq("id", save_id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    await supabase
      .from("saves")
      .update({ status: "error", processed_at: new Date().toISOString() })
      .eq("id", save_id);

    return NextResponse.json(
      { error: err instanceof Error ? err.message : "pipeline failed" },
      { status: 500 }
    );
  }
}

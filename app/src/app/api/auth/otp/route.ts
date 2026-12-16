import { NextRequest, NextResponse } from "next/server";
import { parseOnboardingTags, safeAuthRedirect } from "@/lib/onboarding";
import { setOnboardingCookie } from "@/lib/onboarding-server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const body = await req.json();
  const email = String(body.email ?? "").trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const tags = parseOnboardingTags(body.top_intent_tags);
  if (tags.length > 0) {
    await setOnboardingCookie(tags);
  }

  const next = safeAuthRedirect(body.next);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      shouldCreateUser: false,
    },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

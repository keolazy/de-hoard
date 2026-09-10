import { NextRequest, NextResponse } from "next/server";
import { parseOnboardingTags, safeAuthRedirect } from "@/lib/onboarding";
import { setOnboardingCookie } from "@/lib/onboarding-server";
import { createClient } from "@/lib/supabase/server";

const OAUTH_PROVIDERS = ["apple", "google"] as const;
type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

function isOAuthProvider(value: unknown): value is OAuthProvider {
  return OAUTH_PROVIDERS.includes(value as OAuthProvider);
}

export async function POST(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const body = await req.json();
  const provider = body.provider;

  if (!isOAuthProvider(provider)) {
    return NextResponse.json({ error: "Unsupported auth provider." }, { status: 400 });
  }

  const tags = parseOnboardingTags(body.top_intent_tags);
  if (tags.length > 0) {
    await setOnboardingCookie(tags);
  }

  const next = safeAuthRedirect(body.next);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ url: data.url });
}

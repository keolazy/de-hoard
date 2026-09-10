import { NextRequest, NextResponse } from "next/server";
import { finalizeOnboardingFromCookie } from "@/lib/onboarding-server";
import { safeAuthRedirect } from "@/lib/onboarding";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  const next = safeAuthRedirect(req.nextUrl.searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(`${origin}/onboarding?error=missing_auth_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/onboarding?error=auth_callback_failed`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    try {
      await finalizeOnboardingFromCookie(user.id);
    } catch {
      return NextResponse.redirect(`${origin}/onboarding?error=onboarding_seed_failed`);
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}

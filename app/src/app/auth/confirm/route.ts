import { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { finalizeOnboardingFromCookie } from "@/lib/onboarding-server";
import { normalizeEmailOtpType, safeAuthRedirect } from "@/lib/onboarding";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const tokenHash = req.nextUrl.searchParams.get("token_hash");
  const type = normalizeEmailOtpType(req.nextUrl.searchParams.get("type")) as EmailOtpType | null;
  const next = safeAuthRedirect(req.nextUrl.searchParams.get("next"));

  if (!tokenHash || !type) {
    return NextResponse.redirect(`${origin}/onboarding?error=missing_auth_token`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });

  if (error) {
    return NextResponse.redirect(`${origin}/onboarding?error=auth_confirm_failed`);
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

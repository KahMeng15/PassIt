import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isUpmEmail } from "@/lib/constants";

/**
 * Auth callback — handles magic-link clicks from the OTP email
 * (emailRedirectTo points here). Exchanges the token hash for a session,
 * then enforces the UPM email-domain gate server-side: non-UPM accounts are
 * signed out immediately and bounced back to /login with an error.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") ?? "email";
  // Every sign-in goes through college selection first; a ?next= deep link
  // (remembered by the login form in sessionStorage) is honored after the
  // user confirms their colleges. Same-app paths only (open-redirect guard).
  const rawNext = searchParams.get("next");
  const next =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? `/colleges?next=${encodeURIComponent(rawNext)}`
      : "/colleges";

  if (!tokenHash) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { error, data } = await supabase.auth.verifyOtp({
    type: "email",
    token_hash: tokenHash,
  });

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  const email = data.user.email ?? "";

  if (!isUpmEmail(email)) {
    // Hard gate: reject sessions for non-UPM addresses (e.g. someone changed
    // their email upstream, or the client-side check was bypassed).
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=invalid_domain`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}

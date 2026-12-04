import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_DOMAIN = "upm.edu.my";

/**
 * OAuth callback — Milestone 2 (Kah Meng).
 * Exchanges the auth code for a session, then enforces the UPM email-domain
 * gate. Non-UPM accounts are signed out immediately and redirected to /login
 * with an error message.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/colleges";

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { error, data } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  const email = data.user?.email ?? "";
  const domain = email.split("@")[1]?.toLowerCase();

  if (domain !== ALLOWED_DOMAIN) {
    // Hard gate: kick out non-UPM accounts even if Google let them through
    // (e.g. the `hd` hint didn't apply to their account type).
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=not_upm`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}

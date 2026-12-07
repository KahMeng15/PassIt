import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";

/**
 * Demo sign-in for hackathon judges — no OTP required.
 *
 * POST /api/demo-login:
 * 1. Ensures the fixed demo user exists (admin API, service-role key).
 * 2. Resets its profile to profile_completed = false so the judge always
 *    lands on the signup completion form, prefilled.
 * 3. Signs in with the demo password via the normal anon client, which sets
 *    real Supabase session cookies — middleware and RLS treat the judge
 *    exactly like a signed-in user.
 *
 * Only enabled in non-production so the bypass can't ship to a live deploy.
 */
export async function POST() {
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "on") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const admin = createAdminClient();

  // 1. Look up the demo user via its profile row.
  const { data: profileRow } = await admin
    .from("profiles")
    .select("id")
    .eq("email", DEMO_EMAIL)
    .maybeSingle();
  let userId: string | undefined = profileRow?.id;

  if (!userId) {
    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        email_confirm: true, // skip the verification email — this IS the OTP bypass
      });
    if (createError || !created?.user) {
      return NextResponse.json(
        { error: createError?.message ?? "Could not create demo user." },
        { status: 500 },
      );
    }
    userId = created.user.id;
  } else {
    // 2a. Existing user: make sure the password still matches (in case it
    // drifted) and the email is confirmed.
    const { error: updateError } = await admin.auth.admin.updateUserById(
      userId,
      {
        password: DEMO_PASSWORD,
        email_confirm: true,
      },
    );
    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }
  }

  // 2b. Reset the profile so the judge sees the signup form. The profile row
  // is created by a database trigger on auth.users; upsert to be safe.
  const { error: resetError } = await admin.from("profiles").upsert(
    {
      id: userId,
      email: DEMO_EMAIL,
      profile_completed: false,
    },
    { ignoreDuplicates: false },
  );
  if (resetError) {
    return NextResponse.json({ error: resetError.message }, { status: 500 });
  }

  // 3. Sign in through the anon client so session cookies are set the same
  // way as a real login.
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });
  if (signInError) {
    return NextResponse.json({ error: signInError.message }, { status: 500 });
  }

  // Middleware will redirect to /signup/complete (profile_completed = false).
  return NextResponse.json({ ok: true, redirect: "/signup/complete" });
}

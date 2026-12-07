import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Saves signup step 1 (personal info) as a partial profile update so step 2
 * (college/block) can read it back from the server. Deliberately does NOT
 * set profile_completed — the profile stays "incomplete" until the college
 * step finishes via /api/profile/complete. Replaces the old sessionStorage
 * hand-off, which dropped data whenever storage was unavailable.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const fullName =
    typeof body?.full_name === "string" ? body.full_name.trim() : "";
  const studentYear = body?.student_year;
  const faculty = body?.faculty;

  if (!fullName || fullName.length > 120) {
    return NextResponse.json(
      { error: "A valid full name is required." },
      { status: 400 },
    );
  }
  if (!studentYear || !faculty) {
    return NextResponse.json(
      { error: "Student year and faculty are required." },
      { status: 400 },
    );
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      phone: typeof body?.phone === "string" ? body.phone.trim() || null : null,
      student_year: studentYear,
      faculty,
    })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

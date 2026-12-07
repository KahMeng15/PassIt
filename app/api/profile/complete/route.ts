import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { OFF_CAMPUS } from "@/lib/constants";

/**
 * Saves the signup-completion form (name, phone, year, faculty, college, block).
 * Marks the profile completed so middleware stops redirecting to the form.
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
  const college = body?.college;
  const block = body?.block;

  if (!fullName || fullName.length > 120) {
    return NextResponse.json(
      { error: "A valid full name is required." },
      { status: 400 },
    );
  }
  if (!studentYear || !faculty || !college) {
    return NextResponse.json(
      { error: "Student year, faculty and college are required." },
      { status: 400 },
    );
  }
  // Block must be null for off-campus and a non-empty string otherwise.
  if (college === OFF_CAMPUS && block) {
    return NextResponse.json(
      { error: "Off-campus has no block." },
      { status: 400 },
    );
  }
  if (college !== OFF_CAMPUS && (!block || typeof block !== "string")) {
    return NextResponse.json(
      { error: "Please select your block." },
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
      college,
      block: college === OFF_CAMPUS ? null : block,
      // Only overwrite the avatar when a new picture was uploaded
      ...(typeof body?.avatar_url === "string" && body.avatar_url
        ? { avatar_url: body.avatar_url }
        : {}),
      profile_completed: true,
    })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

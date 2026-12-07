import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";

const PHONE_METHODS: ContactMethod[] = ["whatsapp", "sms"];

/**
 * Creates a listing whose contact is the user's own mobile number.
 * The profile phone is private (the schema blocks client reads via a
 * column-level grant), so the
 * client sends only a flag; this route reads profiles.phone server-side and
 * copies it into contact_value. contact_value is column-blocked from client
 * reads too — the public only ever gets deep links.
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
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const contactMethod = body?.contact_method as ContactMethod | undefined;

  if (!title || title.length > 120) {
    return NextResponse.json(
      { error: "A valid title is required." },
      { status: 400 },
    );
  }
  if (!contactMethod || !PHONE_METHODS.includes(contactMethod)) {
    return NextResponse.json(
      { error: "Mobile number can only be used for WhatsApp or SMS." },
      { status: 400 },
    );
  }

  // Server-side read of the private phone column (allowed via the RLS policy
  // + the server client acting as the signed-in owner).
  const { data: profile } = await supabase
    .from("profiles")
    .select("phone")
    .eq("id", user.id)
    .single();

  if (!profile?.phone) {
    return NextResponse.json(
      { error: "Add a mobile number in your profile first." },
      { status: 400 },
    );
  }

  const { data: listing, error } = await supabase
    .from("listings")
    .insert({
      owner_id: user.id,
      title,
      description:
        typeof body?.description === "string" ? body.description : "",
      category:
        typeof body?.category === "string" && body.category
          ? body.category
          : null,
      price_note: body?.price_note ?? null,
      contact_method: contactMethod,
      contact_value: normalizePhone(profile.phone),
    })
    .select("id")
    .single();

  if (error || !listing) {
    return NextResponse.json(
      { error: error?.message ?? "Insert failed" },
      { status: 500 },
    );
  }

  return NextResponse.json({ id: listing.id });
}

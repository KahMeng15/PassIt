import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const REMINDER_AFTER_DAYS = 14;
const STALE_AFTER_DAYS = 21;

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not set" },
      { status: 500 },
    );
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey,
  );

  const { data: dueListings, error } = await supabase
    .from("listings")
    .select("id, title, owner_id, last_confirmed_at, last_reminded_at")
    .eq("status", "available")
    .lt("last_confirmed_at", daysAgo(REMINDER_AFTER_DAYS))
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  let emailed = 0;
  let markedStale = 0;

  for (const listing of dueListings ?? []) {
    if (listing.last_confirmed_at < daysAgo(STALE_AFTER_DAYS)) {
      const { error: staleError } = await supabase
        .from("listings")
        .update({ status: "stale" })
        .eq("id", listing.id);
      if (!staleError) {
        markedStale++;
      } else {
        console.error(
          `Failed to mark listing ${listing.id} stale:`,
          staleError.message,
        );
      }
      continue;
    }

    if (listing.last_reminded_at) continue;

    const { data: owner } = await supabase
      .from("profiles")
      .select("email, full_name")
      .eq("id", listing.owner_id)
      .single();

    if (!owner) continue;

    const sent = await sendAvailabilityEmail(
      owner.email,
      owner.full_name,
      listing.title,
      `${appUrl}/my-listings`,
    );

    if (sent) {
      const { error: remindError } = await supabase
        .from("listings")
        .update({ last_reminded_at: new Date().toISOString() })
        .eq("id", listing.id);
      if (remindError) {
        console.error(
          `Failed to record reminder for listing ${listing.id}:`,
          remindError.message,
        );
      } else {
        emailed++;
      }
    }
  }

  return NextResponse.json({
    checked_at: new Date().toISOString(),
    listings_due: dueListings?.length ?? 0,
    emails_sent: emailed,
    marked_stale: markedStale,
  });
}

async function sendAvailabilityEmail(
  to: string,
  name: string | null,
  title: string,
  myListingsUrl: string,
): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail) {
    console.warn(
      "BREVO_API_KEY / BREVO_SENDER_EMAIL not set — skipping email for",
      to,
    );
    return false;
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { email: senderEmail, name: "PassIt" },
      to: [{ email: to, name: name ?? undefined }],
      subject: `Is "${title}" still available?`,
      htmlContent: `
        <p>Hi ${escapeHtml(name ?? "there")},</p>
        <p>Please confirm whether <strong>${escapeHtml(title)}</strong> is still available to borrow.</p>
        <p><a href="${myListingsUrl}">Review your listings</a> and choose an availability status.
        If you don&rsquo;t confirm within 7 days, the listing will be marked stale and hidden
        from the browse feed. It won&rsquo;t be deleted.</p>
        <p>This is an automated email; replies aren&rsquo;t monitored.</p>
        <p>&mdash;PassIt availability reminders</p>
      `,
      textContent: `Is "${title}" still available?

Hi ${name ?? "there"},

Please confirm whether "${title}" is still available to borrow.

Review your listings (${myListingsUrl}) and choose an availability status. If you don't confirm within 7 days, the listing will be marked stale and hidden from the browse feed. It won't be deleted.

This is an automated email; replies aren't monitored.

—PassIt availability reminders`,
    }),
  });

  if (!res.ok) {
    console.error("Brevo error:", res.status, await res.text());
    return false;
  }
  return true;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * Availability-check cron endpoint — Milestone 6 (Qaiyyum backend,
 * Kah Meng email links).
 *
 * Vercel Cron calls this daily (see vercel.json). Authenticated via the
 * CRON_SECRET env var (Authorization: Bearer <secret>).
 *
 * Logic per plan.md:
 *  1. Find 'available' listings where last_confirmed_at is older than
 *     CHECK_INTERVAL_DAYS (default 14).
 *  2. Email each lender asking "is this still available?" (Resend).
 *  3. Listings unconfirmed past GRACE_PERIOD_DAYS get status='stale',
 *     which hides them from the browse feed (RLS) but keeps them visible
 *     to the owner.
 *
 * TODO: implement the query loop, email sending, and stale flagging.
 */
const CHECK_INTERVAL_DAYS = 14;
const GRACE_PERIOD_DAYS = 7;

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Service-role client bypasses RLS — safe here because this endpoint is
  // secret-gated and never exposed to the browser.
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

  const cutoff = new Date(Date.now() - CHECK_INTERVAL_DAYS * 24 * 60 * 60 * 1000);

  const { data: dueListings, error } = await supabase
    .from("listings")
    .select("id, title, owner_id, last_confirmed_at")
    .eq("status", "available")
    .lt("last_confirmed_at", cutoff.toISOString())
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // TODO (Qaiyyum):
  //  - for each due listing: send email via Resend (RESEND_API_KEY)
  //  - if last_confirmed_at < now - (CHECK_INTERVAL + GRACE) days,
  //    update status to 'stale'
  return NextResponse.json({
    checked_at: new Date().toISOString(),
    listings_due: dueListings.length,
    message: "Stub — implement email + stale logic (see plan.md milestone 6).",
  });
}

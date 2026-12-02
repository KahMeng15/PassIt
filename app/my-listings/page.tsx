import Link from "next/link";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LISTING_STATUS_LABELS } from "@/lib/constants";

/**
 * My listings — Milestone 5 (Jana: availability nudge UI).
 * Shows all of the signed-in user's listings (including stale ones, which the
 * browse feed hides) and prompts: "Is this still available?" with
 * Yes / Temporarily unavailable (date) / Permanently unavailable.
 * TODO (Jana): build the three-button nudge per item, calling
 * supabase.from('availability_confirmations').insert(...) and updating status.
 */
export default async function MyListingsPage() {
  const { user } = await getSession();
  if (!user) return null; // middleware already redirects

  const supabase = await createClient();
  const { data: listings } = await supabase
    .from("listings")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const rows = (listings ?? []) as Array<{
    id: string;
    title: string;
    status: keyof typeof LISTING_STATUS_LABELS;
    unavailable_until: string | null;
  }>;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <h1>My listings</h1>
      <Link href="/listings/new" className="button" style={{ marginBottom: "1.5rem" }}>
        + List an item
      </Link>

      {!rows.length ? (
        <div className="empty-state">
          <p>You haven&apos;t listed anything yet.</p>
        </div>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "1rem" }}>
          {rows.map((listing) => (
            <li
              key={listing.id}
              style={{
                background: "#fff",
                border: "1px solid var(--border)",
                borderRadius: "0.75rem",
                padding: "1rem",
              }}
            >
              <Link href={`/listings/${listing.id}`} style={{ fontWeight: 600 }}>
                {listing.title}
              </Link>
              <p className="card-meta">
                {LISTING_STATUS_LABELS[listing.status]}
                {listing.unavailable_until ? ` until ${listing.unavailable_until}` : ""}
              </p>
              {/* TODO (Jana): availability nudge buttons here when status is
                  'stale' or last_confirmed_at is older than the check interval. */}
              <Link href={`/listings/${listing.id}/edit`}>Edit</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

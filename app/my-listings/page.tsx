import Link from "next/link";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LISTING_STATUS_LABELS, storagePublicUrl } from "@/lib/constants";

/**
 * My listings — Milestone 5 (Jana: availability nudge UI).
 * Shows all of the signed-in user's listings (including stale ones, which the
 * browse feed hides) and prompts: "Is this still available?" with
 * Yes / Temporarily unavailable (date) / Permanently unavailable.
 * Layout follows the wireframe "Profile View" screen: "Rental's collection"
 * row of photo thumbnails.
 * TODO (Jana): build the three-button nudge per item, calling
 * supabase.from('availability_confirmations').insert(...) and updating status.
 */
export default async function MyListingsPage() {
  const { user, profile } = await getSession();
  if (!user) return null; // middleware already redirects

  const supabase = await createClient();
  const { data: listings } = await supabase
    .from("listings")
    .select("*, listing_images(storage_path, sort_order)")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const rows = (listings ?? []) as Array<{
    id: string;
    title: string;
    status: keyof typeof LISTING_STATUS_LABELS;
    unavailable_until: string | null;
    listing_images?: { id: string; storage_path: string; sort_order: number }[];
  }>;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="page-head">
        <h1>
          {profile?.avatar_url ? (
            <img className="avatar-circle" src={profile.avatar_url} alt="You" />
          ) : (
            <span className="avatar-circle" />
          )}
          {profile?.full_name ?? "User"}
        </h1>
      </div>

      <section style={{ marginBottom: "2rem" }}>
        <h2 style={{ fontSize: "1.05rem", margin: "0 0 0.75rem" }}>
          Rental&apos;s collection:
        </h2>
        {!rows.length ? (
          <div className="empty-state">
            <p>You haven&apos;t listed anything yet.</p>
            <Link href="/listings/new" className="button">
              + List an item
            </Link>
          </div>
        ) : (
          <div className="card-grid">
            {rows.map((listing) => {
              const cover = listing.listing_images?.[0]?.storage_path;
              const statusLabel = LISTING_STATUS_LABELS[listing.status];
              const isAvailable = listing.status === "available";
              return (
                <Link
                  key={listing.id}
                  href={`/listings/${listing.id}`}
                  className="card"
                  style={{ opacity: isAvailable ? 1 : 0.55 }}
                >
                  {cover ? (
                    <img
                      src={storagePublicUrl(supabaseUrl, cover)}
                      alt={listing.title}
                    />
                  ) : (
                    <div className="photo-placeholder">No photo</div>
                  )}
                  <div className="card-body">
                    <p className="card-title">{listing.title}</p>
                    <p className="card-meta">
                      {statusLabel}
                      {listing.unavailable_until
                        ? ` until ${listing.unavailable_until}`
                        : ""}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <Link href="/listings/new" className="button block">
        + List an item
      </Link>
    </div>
  );
}

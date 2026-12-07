import Link from "next/link";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { storagePublicUrl } from "@/lib/constants";
import AvailabilityToggle from "@/components/availability-toggle";
import ListingMenu from "@/components/listing-menu";

/**
 * My listings — Milestone 5 (Sarah UI / Jana + Qaiyyum: availability).
 * Card layout follows the wireframe "007" screen: photo, item title with
 * the ⋮ edit/delete menu, and the Available switch on the title row —
 * ON = available, OFF = unavailable (with "Unavailable until" date box).
 */
export default async function MyListingsPage() {
  const { user, profile } = await getSession();
  if (!user) return null; // middleware already redirects

  const supabase = await createClient();
  const { data: listings } = await supabase
    .from("listings")
    .select(
      "id, owner_id, title, description, category, price_note, contact_method, status, unavailable_until, created_at, listing_images(storage_path, sort_order)",
    )
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const rows = (listings ?? []) as unknown as Array<{
    id: string;
    title: string;
    status: "available" | "unavailable_temp" | "unavailable_perm" | "stale";
    unavailable_until: string | null;
    listing_images?: { id: string; storage_path: string; sort_order: number }[];
  }>;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  // Like counts per listing, so owners can see how much interest each item
  // has. One grouped query (read-only heart, not a like button — owners
  // can't like their own listings).
  const listingIds = rows.map((r) => r.id);
  const likeCounts = new Map<string, number>();
  if (listingIds.length) {
    const { data: likeRows } = await supabase
      .from("listing_likes")
      .select("listing_id")
      .in("listing_id", listingIds);
    for (const row of (likeRows ?? []) as { listing_id: string }[]) {
      likeCounts.set(row.listing_id, (likeCounts.get(row.listing_id) ?? 0) + 1);
    }
  }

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
              const isAvailable = listing.status === "available";
              return (
                <div
                  key={listing.id}
                  className={`card listing-card${isAvailable ? "" : " unavailable"}`}
                >
                  <div className="card-photo">
                    <Link href={`/listings/${listing.id}?from=my-listings`}>
                      {cover ? (
                        <img
                          src={storagePublicUrl(supabaseUrl, cover)}
                          alt={listing.title}
                        />
                      ) : (
                        <div className="photo-placeholder">No photo</div>
                      )}
                    </Link>
                    <div className="card-photo-menu">
                      <ListingMenu listingId={listing.id} />
                    </div>
                  </div>
                  <div className="card-body">
                    <div className="listing-title-row">
                      <p className="card-title">
                        {listing.title}
                        {/* Read-only like counter beside the item name */}
                        <span
                          className="like-count-display"
                          title={`${likeCounts.get(listing.id) ?? 0} like(s) for this item`}
                        >
                          <svg
                            className="like-heart"
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                          >
                            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                          </svg>
                          {likeCounts.get(listing.id) ?? 0}
                        </span>
                      </p>
                      <AvailabilityToggle
                        listingId={listing.id}
                        initialAvailable={isAvailable}
                        initialStatus={listing.status}
                        unavailableUntil={listing.unavailable_until}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Link href="/listings/new?from=my-listings" className="button block">
        + List an item
      </Link>
    </div>
  );
}

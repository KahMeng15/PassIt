import Link from "next/link";
import BackButton from "@/components/back-button";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { storagePublicUrl } from "@/lib/constants";

/**
 * Liked items page — opened by tapping "Liked items:" on the profile page.
 * Shows every item the user liked as a scrollable grid of cards, each
 * linking to the listing detail. Back button returns to the profile.
 */
export default async function LikedItemsPage() {
  const { user } = await getSession();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: favListings } = await supabase
    .from("listing_likes")
    .select(
      "listing_id, created_at, listings!listing_likes_listing_id_fkey (id, title, status, listing_images(storage_path, sort_order))",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const favRows = (favListings ?? []) as unknown as Array<{
    listing_id: string;
    listings?: {
      id: string;
      title: string;
      listing_images?: { storage_path: string }[];
    } | null;
  }>;
  // Likes pointing to listings the viewer can no longer see join as null
  const visibleFavs = favRows.filter((f) => f.listings);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="page-head">
        <BackButton ariaLabel="Back to profile" to="/profile" />
        <h1>Liked items:</h1>
      </div>

      {!visibleFavs.length ? (
        <div className="empty-state">
          <p>Nothing liked yet. Tap the heart on any item to save it here.</p>
          <Link href="/browse" className="button">
            Browse items
          </Link>
        </div>
      ) : (
        <div className="card-grid">
          {visibleFavs.map((fav) => {
            if (!fav.listings) return null;
            const cover = fav.listings.listing_images?.[0]?.storage_path;
            return (
              <Link
                key={fav.listing_id}
                href={`/listings/${fav.listings.id}?from=liked`}
                className="card"
                title={fav.listings.title}
              >
                {cover ? (
                  <img
                    src={storagePublicUrl(supabaseUrl, cover)}
                    alt={fav.listings.title}
                  />
                ) : (
                  <div className="photo-placeholder">No photo</div>
                )}
                <div className="card-body">
                  <p className="card-title">{fav.listings.title}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

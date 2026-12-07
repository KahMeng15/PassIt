import Link from "next/link";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LISTING_STATUS_LABELS, storagePublicUrl } from "@/lib/constants";
import { SignOutButton } from "@/components/sign-out-button";
import { EditProfileForm } from "./edit-profile-form";

/**
 * Profile page — stretch goal (Jana) + Auth milestone (profile editing).
 * Layout follows the wireframe "Profile View" screen: avatar + name with a
 * back arrow, "Rental's collection:" photo strip, and a "History:" list of
 * the user's listings with availability status — followed by the editable
 * signup-fields form (name, phone, year, faculty, college, block).
 */
export default async function ProfilePage() {
  const { user, profile } = await getSession();
  if (!user) return null; // middleware already redirects

  const supabase = await createClient();
  const { data: listings } = await supabase
    .from("listings")
    .select(
      "id, owner_id, title, description, category, price_note, contact_method, status, created_at, listing_images(storage_path, sort_order)",
    )
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const rows = (listings ?? []) as unknown as Array<{
    id: string;
    title: string;
    status: keyof typeof LISTING_STATUS_LABELS;
    listing_images?: { id: string; storage_path: string; sort_order: number }[];
  }>;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  // Liked items: the user's likes joined to listings. RLS in
  // 0004_listing_likes.sql lets a user read all likes (counts are public);
  // filtering to user_id shows only their own.
  const { data: favListings } = await supabase
    .from("listing_likes")
    .select(
      "listing_id, created_at, listings!listing_likes_listing_id_fkey (id, title, status, listing_images(storage_path, sort_order))",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const favRows = (favListings ?? []) as unknown as Array<{
    listing_id: string;
    created_at: string;
    listings?: {
      id: string;
      title: string;
      status: keyof typeof LISTING_STATUS_LABELS | null;
      listing_images?: { id: string; storage_path: string; sort_order: number }[];
    } | null;
  }>;

  // RLS hides listings the viewer can no longer see (e.g. owner made one
  // unavailable). A like row can then join to null — filter those out.
  const visibleFavs = favRows.filter((f) => f.listings);

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      {/* Wireframe top row: black avatar circle + username, back arrow */}
      <div className="profile-top-row">
        {profile?.avatar_url ? (
          <img className="avatar-circle" src={profile.avatar_url} alt="You" />
        ) : (
          <span className="avatar-circle" />
        )}
        <span className="profile-username">
          {profile?.full_name ?? "User"}
        </span>
        <Link href="/" className="profile-back" aria-label="Back to home">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
        </Link>
      </div>

      <section style={{ marginBottom: "1.25rem" }}>
        <h2 className="profile-section-title">Liked items:</h2>
        {!visibleFavs.length ? (
          <div className="empty-state">
            <p>Nothing liked yet. Tap the heart on any item to save it here.</p>
          </div>
        ) : (
          <div className="collection-strip">
            {visibleFavs.map((fav) => {
              if (!fav.listings) return null; // listing deleted; cascade cleans up
              const cover = fav.listings.listing_images?.[0]?.storage_path;
              return (
                <Link
                  key={fav.listing_id}
                  href={`/listings/${fav.listings.id}`}
                  className="collection-thumb"
                  title={fav.listings.title}
                >
                  {cover ? (
                    <img
                      src={storagePublicUrl(supabaseUrl, cover)}
                      alt={fav.listings.title}
                    />
                  ) : null}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section style={{ marginBottom: "1.25rem" }}>
        <h2 className="profile-section-title">Rental&apos;s collection:</h2>
        {!rows.length ? (
          <div className="empty-state">
            <p>You haven&apos;t listed anything yet.</p>
            <Link href="/listings/new" className="button">
              + List an item
            </Link>
          </div>
        ) : (
          <div className="collection-strip">
            {rows.map((listing) => {
              const cover = listing.listing_images?.[0]?.storage_path;
              return (
                <Link
                  key={listing.id}
                  href={`/listings/${listing.id}`}
                  className="collection-thumb"
                  title={listing.title}
                >
                  {cover ? (
                    <img
                      src={storagePublicUrl(supabaseUrl, cover)}
                      alt={listing.title}
                    />
                  ) : null}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section style={{ marginBottom: "2rem" }}>
        <h2 className="profile-section-title">History:</h2>
        {!rows.length ? (
          <p style={{ color: "var(--muted)" }}>No listings yet.</p>
        ) : (
          <ul className="history-list">
            {rows.map((listing) => (
              <li key={listing.id}>
                <Link href={`/listings/${listing.id}`} className="history-item">
                  <span className="history-thumb" />
                  <span className="history-lines">
                    <span className="history-line primary">{listing.title}</span>
                    <span className="history-line">
                      {LISTING_STATUS_LABELS[listing.status]}
                    </span>
                  </span>
                  <span className="history-check">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Editable signup fields (email is read-only) */}
      <section style={{ marginBottom: "2rem" }}>
        <h2 className="profile-section-title">Profile details:</h2>
        {profile ? (
          <EditProfileForm
            profile={{
              email: profile.email,
              full_name: profile.full_name,
              phone: profile.phone,
              student_year: profile.student_year,
              faculty: profile.faculty,
              college: profile.college,
              block: profile.block,
            }}
          />
        ) : (
          <p className="error-text">Not signed in.</p>
        )}
      </section>

      {/* Sign out lives here instead of the global header */}
      <section style={{ marginBottom: "2rem" }}>
        <SignOutButton />
      </section>
    </div>
  );
}

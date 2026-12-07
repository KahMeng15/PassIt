import Link from "next/link";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EditProfileForm } from "./edit-profile-form";
import { SignOutButton } from "@/components/sign-out-button";
import { LISTING_STATUS_LABELS, storagePublicUrl } from "@/lib/constants";

/** Maps a profile.college value (UPM_COLLEGES entries) to a logo id in public/colleges/. */
const COLLEGE_LOGO_IDS: Record<string, string> = {
  "Chancellor College (KC)": "kc",
  "Sultan Alaeddin Suleiman Shah College (KOSASS)": "kosass",
  "Pendeta Za'ba College (KPZ)": "kpz",
  "Tun Dr Ismail College (KTDI)": "ktdi",
  "Tenth College (K10)": "k10",
  "Twelfth College (K12)": "k12",
  "Fourteenth College (K14)": "k14",
  "Aishah Ghani College (KTAG)": "ktag",
  "Mustaffa Babjee College (KMB)": "kmb",
  "Sri Rajang College (UPMS, Bintulu Campus)": "upms",
};

/**
 * Profile page — stretch goal (Jana) + Auth milestone (profile editing).
 * Layout follows the wireframe "Profile View" screen: avatar + name (with
 * UPM-verified chip and college badge), stats row, "Rental's collection:"
 * photo strip, and a "History:" list of the user's listings with
 * availability status — followed by the editable profile-details form.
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
  const activeCount = rows.filter((r) => r.status === "available").length;
  const joined = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-MY", {
        month: "short",
        year: "numeric",
      })
    : null;
  const collegeLogo = COLLEGE_LOGO_IDS[profile?.college ?? ""];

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
      listing_images?: {
        id: string;
        storage_path: string;
        sort_order: number;
      }[];
    } | null;
  }>;

  // RLS hides listings the viewer can no longer see (e.g. owner made one
  // unavailable). A like row can then join to null — filter those out.
  const visibleFavs = favRows.filter((f) => f.listings);

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      {/* Wireframe top row: back arrow, avatar, username, college badge */}
      <div className="profile-top-row">
        <Link href="/browse" className="profile-back" aria-label="Back to home">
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
        {/* Clicking the avatar jumps into edit mode with the file picker open */}
        <Link
          href="/profile?edit=avatar"
          className="avatar-circle profile-avatar-link"
          aria-label="Change profile picture"
          title="Change profile picture"
        >
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="You" />
          ) : (
            <span className="avatar-initial">
              {(profile?.full_name ?? "U").charAt(0).toUpperCase()}
            </span>
          )}
        </Link>
        <span className="profile-username">{profile?.full_name ?? "User"}</span>
        {/* Edit Profile — beside the name, opens the profile-details page */}
        <Link
          href="/profile/edit"
          className="button secondary profile-edit-inline"
          aria-label="Edit Profile"
        >
          Edit Profile
        </Link>
      </div>

      {/* Stats row */}
      <div className="profile-stats">
        <div className="profile-stat">
          <span className="profile-stat-num">{rows.length}</span>
          <span className="profile-stat-label">Total listed</span>
        </div>
        {joined && (
          <div className="profile-stat">
            <span className="profile-stat-num">{joined}</span>
            <span className="profile-stat-label">Member since</span>
          </div>
        )}
      </div>

      {/* My Likes card — everything lives on /profile/liked */}
      <Link href="/profile/liked" className="profile-nav-card">
        <span className="profile-nav-card-icon danger">
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </span>
        My Likes
        <svg
          className="profile-nav-card-chevron"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </Link>

      {/* My Listings card — leads to the user's listings manager */}
      <Link href="/my-listings?from=profile" className="profile-nav-card">
        <span className="profile-nav-card-icon">
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </span>
        My Listings
        <svg
          className="profile-nav-card-chevron"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </Link>

      {/* Likes row and inline profile form were removed — editing lives on
          /profile/edit (Edit Profile button above), Sign out stays below */}
      <div className="profile-signout">
        <SignOutButton />
      </div>
    </div>
  );
}

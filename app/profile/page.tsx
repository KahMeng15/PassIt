import Link from "next/link";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EditProfileForm } from "./edit-profile-form";
import { SignOutButton } from "@/components/sign-out-button";
import { LISTING_STATUS_LABELS, storagePublicUrl } from "@/lib/constants";

/** Maps a profile.college value (UPM_COLLEGES entries) to a logo id in public/colleges/. */
const COLLEGE_LOGO_IDS: Record<string, string> = {
  "Chancellor College (Kolej Canselor)": "kc",
  "Sultan Alaeddin Suleiman Shah College (KOSASS)": "kosass",
  "Kolej Pendeta Za'ba (KPZ)": "kpz",
  "Kolej Tun Dr Ismail (KTDI)": "ktdi",
  "Tenth College (K10)": "k10",
  "Twelfth College (K12)": "k12",
  "Fourteenth College (K14)": "k14",
  "Tan Sri Aishah Ghani College (KTAG)": "ktag",
  "Tan Sri Mustaffa Babjee College (KMB)": "kmb",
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
    .select("*, listing_images(storage_path, sort_order)")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const rows = (listings ?? []) as Array<{
    id: string;
    title: string;
    status: keyof typeof LISTING_STATUS_LABELS;
    listing_images?: { id: string; storage_path: string; sort_order: number }[];
  }>;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const activeCount = rows.filter(
    (r) => r.status === "available",
  ).length;
  const joined = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-MY", {
        month: "short",
        year: "numeric",
      })
    : null;
  const collegeLogo = COLLEGE_LOGO_IDS[profile?.college ?? ""];

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      {/* Wireframe top row: back arrow, avatar, username, college badge */}
      <div className="profile-top-row">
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
        {/* Clicking the avatar jumps into edit mode with the file picker open */}
        <Link
          href="/profile?edit=avatar"
          className="avatar-circle profile-avatar-link"
          aria-label="Change profile picture"
          title="Change profile picture"
        >
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="You" />
          ) : null}
        </Link>
        <span className="profile-username">
          {profile?.full_name ?? "User"}
        </span>
        {collegeLogo && (
          <img
            className="profile-college-badge"
            src={`/colleges/${collegeLogo}.png`}
            alt={profile?.college ?? ""}
            title={profile?.college ?? ""}
          />
        )}
      </div>

      {/* Stats row */}
      <div className="profile-stats">
        <div className="profile-stat">
          <span className="profile-stat-num">{activeCount}</span>
          <span className="profile-stat-label">active listings</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat-num">{rows.length}</span>
          <span className="profile-stat-label">total listed</span>
        </div>
        {joined && (
          <div className="profile-stat">
            <span className="profile-stat-num">{joined}</span>
            <span className="profile-stat-label">member since</span>
          </div>
        )}
      </div>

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

      {/* Likes row (wireframe: circular heart icon + label) */}
      <section style={{ marginBottom: "2rem" }}>
        <Link href="/" className="profile-likes-row">
          <span className="profile-likes-icon">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </span>
          Likes
        </Link>
      </section>

      {/* Editable signup fields (email is read-only) */}
      <section style={{ marginBottom: "2rem" }}>
        <h2 className="profile-section-title">Profile details:</h2>
        {profile ? (
          <EditProfileForm
            avatarUrl={profile.avatar_url}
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

      {/* Sign out at the very bottom of the page, centered */}
      <div className="profile-signout">
        <SignOutButton />
      </div>
    </div>
  );
}

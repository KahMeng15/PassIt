"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Header navigation. The avatar link is hidden on /profile (the page has
 * its own avatar in the header row) but shown on every other page.
 */
export default function HeaderNav({
  signedIn,
  avatarUrl,
  name,
}: {
  signedIn: boolean;
  avatarUrl: string | null;
  name: string | null;
}) {
  const pathname = usePathname();
  // The avatar is hidden while on the profile pages — the page shows its
  // own header/avatar, and the edit page has the picture picker.
  const onProfile = pathname.startsWith("/profile");

  return (
    <nav>
      <Link href="/browse">Browse</Link>
      {signedIn ? (
        <>
          <Link href="/my-listings">My Listings</Link>
          {!onProfile && (
            <Link
              href="/profile"
              className="avatar-circle"
              aria-label="My profile"
              title={name ?? "My profile"}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={name ?? "Profile"} />
              ) : (
                <span style={{ color: "#fff", fontSize: "0.9rem" }}>
                  {name?.charAt(0).toUpperCase() ?? "U"}
                </span>
              )}
            </Link>
          )}
        </>
      ) : (
        <Link href="/login">Sign in</Link>
      )}
    </nav>
  );
}

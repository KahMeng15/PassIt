"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Round back-arrow button that returns the user to where they actually came
 * from. Two modes:
 * - `to` given: navigates to that path directly.
 * - no `to`: true browser back (router.back) when the user arrived from
 *   inside the app; falls back to the given `fallback` (or "/") otherwise —
 *   so a detail page opened from My Listings returns there, and one opened
 *   directly (fresh tab / shared link) still lands somewhere sensible.
 */
export default function BackButton({
  ariaLabel = "Go back",
  to,
  fallback = "/",
}: {
  ariaLabel?: string;
  /** Navigate to this path instead of history-aware back. */
  to?: string;
  /** Where to go when there is no in-app history to go back to. */
  fallback?: string;
}) {
  const router = useRouter();
  const [cameFromInside, setCameFromInside] = useState<boolean | null>(null);

  useEffect(() => {
    const ref = document.referrer;
    try {
      const refOrigin = ref ? new URL(ref).origin : "";
      setCameFromInside(refOrigin === window.location.origin);
    } catch {
      setCameFromInside(false);
    }
  }, []);

  function handleClick() {
    if (to) {
      router.push(to);
      return;
    }
    // Arrived from inside the app (or history exists) → real back keeps the
    // exact previous page and scroll; otherwise fall back to a sane page.
    if (cameFromInside !== false && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallback);
    }
  }

  return (
    <button
      type="button"
      className="profile-back back-button"
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={handleClick}
    >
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
    </button>
  );
}

"use client";

import { useState, useTransition } from "react";
import { toggleFavourite } from "@/app/actions/favourites";

/**
 * Heart favourite button. Filled/coloured when the item is liked; toggles
 * via the toggleFavourite server action (persisted per user in Supabase).
 */
export function FavouriteButton({
  listingId,
  liked: initiallyLiked,
  count,
  signedIn,
}: {
  listingId: string;
  liked: boolean;
  /** Optional public like count rendered next to the heart. */
  count?: number;
  /** Signed-out visitors see the heart but can't toggle (RLS blocks writes). */
  signedIn: boolean;
}) {
  const [liked, setLiked] = useState(initiallyLiked);
  const [likeCount, setLikeCount] = useState(count ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    if (!signedIn) {
      setError("Sign in to save favourites");
      return;
    }
    setError(null);
    const next = !liked;
    startTransition(async () => {
      // Optimistic update; revert on error.
      setLiked(next);
      if (likeCount !== null) setLikeCount(likeCount + (next ? 1 : -1));
      const res = await toggleFavourite(listingId);
      if (res.error) {
        setError(res.error);
        setLiked(!next);
        if (likeCount !== null) setLikeCount(likeCount + (next ? -1 : 1));
      }
    });
  }

  return (
    <span className="favourite-wrap">
      <button
        type="button"
        className={`favourite-button${liked ? " liked" : ""}`}
        onClick={handleClick}
        disabled={pending}
        aria-pressed={liked}
        aria-label={liked ? "Remove from favourites" : "Add to favourites"}
        title={signedIn ? undefined : "Sign in to save favourites"}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill={liked ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
        {likeCount !== null && <span className="favourite-count">{likeCount}</span>}
      </button>
      {error && <span className="favourite-error">{error}</span>}
    </span>
  );
}

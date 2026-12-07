"use client";

import { useState } from "react";
import { toggleLike } from "@/app/actions/likes";

/**
 * Heart like button for listings. Optimistic flip (fills/unfills instantly,
 * server syncs in the background and reverts on error) with a pop animation,
 * matching the availability switch's feel. Hidden for the owner — the page
 * simply doesn't render it for own listings.
 */
export default function LikeButton({
  listingId,
  initialLiked,
  initialCount,
  size = "md",
}: {
  listingId: string;
  initialLiked: boolean;
  initialCount: number;
  size?: "md" | "sm";
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [popping, setPopping] = useState(false);

  async function handleClick() {
    const nextLiked = !liked;
    // Optimistic: flip the heart and adjust the count immediately
    setLiked(nextLiked);
    setCount((c) => c + (nextLiked ? 1 : -1));
    setPopping(true);
    setTimeout(() => setPopping(false), 300);

    const { liked: savedLiked, error } = await toggleLike(listingId);
    if (error) {
      // Revert on failure so the UI never lies
      setLiked(!nextLiked);
      setCount((c) => c + (nextLiked ? -1 : 1));
      return;
    }
    setLiked(savedLiked);
  }

  return (
    <button
      type="button"
      className={`like-button${liked ? " liked" : ""}${popping ? " popping" : ""} like-button-${size}`}
      onClick={handleClick}
      aria-pressed={liked}
      aria-label={liked ? "Unlike this listing" : "Like this listing"}
      title={liked ? "Remove from your likes" : "Add to your likes"}
    >
      <svg
        className="like-heart"
        xmlns="http://www.w3.org/2000/svg"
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
      <span className="like-count">{count}</span>
    </button>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Three-dot menu on My Listings cards. Opens a small dropdown with two
 * options: Edit (→ edit page) and Delete — Delete first shows a dark
 * confirmation dialog ("You cannot undo this action", Go back / Yes, delete)
 * before removing the listing; its images cascade via the FK.
 * Click-outside closes the menu.
 */
export default function ListingMenu({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  async function handleDelete() {
    setDeleting(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("listings")
      .delete()
      .eq("id", listingId);
    setDeleting(false);
    if (error) {
      setError(error.message);
      return;
    }
    setConfirmOpen(false);
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="listing-menu-root" ref={wrapRef}>
      <button
        type="button"
        className="listing-menu-button"
        aria-label="Listing options"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        ⋯
      </button>

      {open && (
        <div className="listing-menu">
          <button
            type="button"
            className="listing-menu-option"
            onClick={() => {
              setOpen(false);
              router.push(`/listings/${listingId}/edit?from=my-listings`);
            }}
          >
            Edit
          </button>
          <button
            type="button"
            className="listing-menu-option danger"
            onClick={() => {
              setOpen(false);
              setError(null);
              setConfirmOpen(true);
            }}
          >
            Delete
          </button>
          {error && <p className="listing-menu-error">{error}</p>}
        </div>
      )}

      {/* Delete confirmation — dark modal per the wireframe. Rendered through
          a portal to <body> so no card's ⋮ button (z-index stacking contexts
          in the grid) can paint above it. */}
      {confirmOpen &&
        createPortal(
          <div
            className="delete-confirm-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
            onClick={() => !deleting && setConfirmOpen(false)}
          >
            <div
              className="delete-confirm"
              onClick={(e) => e.stopPropagation()}
            >
              <p id="delete-confirm-title" className="delete-confirm-title">
                Delete this listing?
              </p>
              <p className="delete-confirm-sub">You cannot undo this action</p>
              <div className="delete-confirm-actions">
                <button
                  type="button"
                  className="delete-confirm-option"
                  disabled={deleting}
                  onClick={() => setConfirmOpen(false)}
                >
                  Go back
                </button>
                <button
                  type="button"
                  className={`delete-confirm-option danger${deleting ? " busy" : ""}`}
                  disabled={deleting}
                  onClick={handleDelete}
                >
                  {deleting ? "Deleting…" : "Yes, delete"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

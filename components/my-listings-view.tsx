"use client";

import Link from "next/link";
import BackButton from "@/components/back-button";
import AvailabilityToggle from "@/components/availability-toggle";
import ListingMenu from "@/components/listing-menu";
import { storagePublicUrl } from "@/lib/constants";
import { useEffect, useState } from "react";

type ListingRow = {
  id: string;
  title: string;
  isAvailable: boolean;
  cover: string | null;
  status: "available" | "unavailable_temp" | "unavailable_perm" | "stale";
  unavailableUntil: string | null;
};

/**
 * Client shell for My Listings. Remembers the origin in sessionStorage:
 * arriving with ?from=profile sets "profile"; later visits in the same tab
 * keep the profile-style header (arrow + Rental's collection) so the detail
 * round-trip preserves context. Header nav (no marker) shows avatar + name.
 */
export default function MyListingsView({
  rows,
  likeCounts,
  fromParam,
  avatarUrl,
  userName,
  supabaseUrl,
}: {
  rows: ListingRow[];
  likeCounts: Record<string, number>;
  fromParam?: string;
  avatarUrl: string | null;
  userName: string | null;
  supabaseUrl: string;
}) {
  const [origin, setOrigin] = useState<string | null>(fromParam ?? null);

  useEffect(() => {
    if (fromParam === "profile") {
      sessionStorage.setItem("my-listings-origin", "profile");
      setOrigin("profile");
    } else {
      setOrigin(sessionStorage.getItem("my-listings-origin"));
    }
  }, [fromParam]);

  const fromProfile = origin === "profile";

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      {fromProfile ? (
        <div className="page-head">
          <BackButton ariaLabel="Back to profile" to="/profile" />
          <h1>Rental&apos;s collection:</h1>
        </div>
      ) : (
        <div className="page-head">
          <h1>
            {avatarUrl ? (
              <img className="avatar-circle" src={avatarUrl} alt="You" />
            ) : (
              <span className="avatar-circle" />
            )}
            {userName ?? "User"}
          </h1>
        </div>
      )}

      <section style={{ marginBottom: "2rem" }}>
        {!rows.length ? (
          <div className="empty-state">
            <p>You haven&apos;t listed anything yet.</p>
            <Link href="/listings/new?from=my-listings" className="button">
              + List an item
            </Link>
          </div>
        ) : (
          <div className="card-grid">
            {rows.map((listing) => {
              const isAvailable = listing.isAvailable;
              return (
                <div
                  key={listing.id}
                  className={`card listing-card${isAvailable ? "" : " unavailable"}`}
                >
                  <div className="card-photo">
                    <Link href={`/listings/${listing.id}?from=my-listings`}>
                      {listing.cover ? (
                        <img
                          src={storagePublicUrl(supabaseUrl, listing.cover)}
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
                          title={`${likeCounts[listing.id] ?? 0} like(s) for this item`}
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
                          {likeCounts[listing.id] ?? 0}
                        </span>
                      </p>
                      <AvailabilityToggle
                        listingId={listing.id}
                        initialAvailable={isAvailable}
                        initialStatus={listing.status}
                        unavailableUntil={listing.unavailableUntil}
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

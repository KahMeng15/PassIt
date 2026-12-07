import Link from "next/link";
import { LISTING_STATUS_LABELS } from "@/lib/constants";

/**
 * Dev-only template preview of the My Listings page ("Profile View" screen).
 * Renders the same layout as app/my-listings/page.tsx with sample data,
 * so the design can be checked without signing in.
 */

// A 1x1 gray SVG as a stand-in photo (replace with real storage URLs later)
function placeholder(label: string) {
  return (
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#d9e0ec"/><text x="200" y="155" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#6b7280">${label}</text></svg>`,
    )
  );
}

const SAMPLE = [
  {
    id: "sample-1",
    title: "Corporate shirt (male, size L)",
    status: "available" as const,
    unavailable_until: null,
    cover: placeholder("photo 1"),
  },
  {
    id: "sample-2",
    title: "Scientific calculator fx-570",
    status: "available" as const,
    unavailable_until: null,
    cover: placeholder("photo 2"),
  },
  {
    id: "sample-3",
    title: "Tent (4 person)",
    status: "unavailable_temp" as const,
    unavailable_until: "2026-12-20",
    cover: placeholder("photo 3"),
  },
];

export default function MyListingsPreviewPage() {
  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="page-head">
        <h1>
          <span className="avatar-circle" />
          vnsaera
        </h1>
      </div>

      <section style={{ marginBottom: "2rem" }}>
        <h2 style={{ fontSize: "1.05rem", margin: "0 0 0.75rem" }}>
          Rental&apos;s collection:
        </h2>
        <div className="card-grid">
          {SAMPLE.map((listing) => {
            const statusLabel = LISTING_STATUS_LABELS[listing.status];
            const isAvailable = listing.status === "available";
            return (
              <Link
                key={listing.id}
                href="/dev/detail-preview"
                className="card"
                style={{ opacity: isAvailable ? 1 : 0.55 }}
              >
                <img src={listing.cover} alt={listing.title} />
                <div className="card-body">
                  <p className="card-title">{listing.title}</p>
                  <p className="card-meta">
                    {statusLabel}
                    {listing.unavailable_until
                      ? ` until ${listing.unavailable_until}`
                      : ""}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <Link href="/listings/new" className="button block">
        + List an item
      </Link>
    </div>
  );
}

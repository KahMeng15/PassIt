import Link from "next/link";
import { LISTING_STATUS_LABELS } from "@/lib/constants";

/**
 * Dev-only template preview of the Profile page.
 * Renders the same layout as app/profile/page.tsx with sample data,
 * so the design can be checked without signing in.
 */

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
    cover: placeholder("photo 1"),
  },
  {
    id: "sample-2",
    title: "Scientific calculator fx-570",
    status: "available" as const,
    cover: placeholder("photo 2"),
  },
  {
    id: "sample-3",
    title: "Tent (4 person)",
    status: "unavailable_temp" as const,
    cover: placeholder("photo 3"),
  },
  {
    id: "sample-4",
    title: "Wireless microphone",
    status: "available" as const,
    cover: placeholder("photo 4"),
  },
];

export default function ProfilePreviewPage() {
  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="profile-top-row">
        <span className="avatar-circle" />
        <span className="profile-username">Jana</span>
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
      </div>

      <section style={{ marginBottom: "1.25rem" }}>
        <h2 className="profile-section-title">Rental&apos;s collection:</h2>
        <div className="collection-strip">
          {SAMPLE.map((listing) => (
            <a
              key={listing.id}
              href="/dev/detail-preview"
              className="collection-thumb"
              title={listing.title}
            >
              <img src={listing.cover} alt={listing.title} />
            </a>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: "2rem" }}>
        <h2 className="profile-section-title">History:</h2>
        <ul className="history-list">
          {SAMPLE.map((listing) => (
            <li key={listing.id}>
              <a href="/dev/detail-preview" className="history-item">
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
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

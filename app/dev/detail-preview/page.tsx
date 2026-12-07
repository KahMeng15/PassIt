import { CONTACT_METHODS, contactLink } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";
import { ImageGallery } from "@/components/image-gallery";
import { ContactIcon } from "@/components/contact-icon";
import BackButton from "@/components/back-button";

/**
 * Dev-only template preview of the borrower's detail card (Borrower's POV).
 * Renders the same layout as app/listings/[id]/page.tsx with sample data,
 * so the design can be checked without a real listing ID in Supabase.
 */

// A 1x1 gray pixel as a stand-in photo (replace with real storage URLs later)
const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#d9e0ec"/><text x="200" y="155" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#6b7280">photo 1</text></svg>`,
  );
const PLACEHOLDER2 = PLACEHOLDER.replace("photo 1", "photo 2");

const SAMPLE = {
  title: "Corporate shirt (male, size L)",
  description:
    "Worn twice for corporate events only. Clean and pressed. Good for PEP/interview week if you only need it once!",
  price_note: "RM 0/day",
  category: "Clothing",
  contact_method: "whatsapp" as ContactMethod,
  contact_value: "60123456789",
  owner_name: "vnsaera",
  updated_at: new Date().toISOString(),
  images: [
    { id: "sample-1", url: PLACEHOLDER },
    { id: "sample-2", url: PLACEHOLDER2 },
  ],
};

export default function DetailPreviewPage() {
  const contactLabel =
    CONTACT_METHODS.find((m) => m.value === SAMPLE.contact_method)?.label ??
    "Message";
  // contactLink() expects a Listing shape; only title is used for the message
  const href = contactLink(SAMPLE.contact_method, SAMPLE.contact_value, {
    id: "preview",
    owner_id: "preview",
    title: SAMPLE.title,
    description: SAMPLE.description,
    price_note: SAMPLE.price_note,
    category: SAMPLE.category,
    contact_method: SAMPLE.contact_method,
    contact_value: SAMPLE.contact_value,
    status: "available",
    unavailable_until: null,
    last_confirmed_at: SAMPLE.updated_at,
    created_at: SAMPLE.updated_at,
    updated_at: SAMPLE.updated_at,
  });
  const updatedAt = new Date(SAMPLE.updated_at).toLocaleDateString("en-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="detail-card">
      <div className="owner-row">
        <BackButton ariaLabel="Back to previous page" />
        <span className="avatar-circle" />
        <div>
          <p className="owner-name">{SAMPLE.owner_name}</p>
          <p className="owner-sub">Update last: {updatedAt}</p>
        </div>
      </div>

      <ImageGallery images={SAMPLE.images} alt={SAMPLE.title} />

      <h1 style={{ fontSize: "1.2rem", margin: "0 0 0.75rem" }}>
        {SAMPLE.title}
      </h1>

      <div className="spec-row">
        <span className="spec-label">Category:</span>
        <span>{SAMPLE.category}</span>
      </div>
      <div className="spec-row">
        <span className="spec-label">Renting Fees:</span>
        <span>{SAMPLE.price_note}</span>
      </div>

      <p style={{ whiteSpace: "pre-wrap", marginTop: "1rem" }}>
        {SAMPLE.description}
      </p>

      <a
        className="button block contact-button"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        style={{ marginTop: "1.25rem" }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <ContactIcon method={SAMPLE.contact_method} />
          Text Me
        </span>
      </a>
    </div>
  );
}

import ListingForm from "@/components/listings/listing-form";

/**
 * Dev-only preview of the EDIT-listing form (same layout as the create form,
 * pre-filled with sample values and one existing image placeholder).
 * Submitting here will fail without Supabase env vars.
 */

// A gray SVG stand-in for an existing stored image
const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#d9e0ec"/><text x="200" y="155" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#6b7280">existing photo</text></svg>`,
  );

export default function EditListingPreviewPage() {
  return (
    <ListingForm
      initial={{
        id: "preview-listing",
        title: "book",
        description: "Used for one semester, all pages intact. Good for CCS3200 reading.",
        category: "Books",
        price_note: "RM2/day",
        contact_method: "whatsapp",
        contact_value: "",
      }}
      existingImages={[
        {
          id: "preview-img-1",
          storage_path: "preview/cover.svg",
          sort_order: 0,
        },
      ]}
    />
  );
}

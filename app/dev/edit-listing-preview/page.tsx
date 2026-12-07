import { Suspense } from "react";
import ListingForm from "@/components/listings/listing-form";

/**
 * Dev-only preview of the EDIT-listing form (same layout as the create form,
 * pre-filled with sample values and sample image thumbnails).
 * Submitting here will fail without Supabase env vars.
 */

// Colored SVG stand-ins for stored images (data URLs load reliably)
function swatch(label: string, color: string) {
  return (
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="${color}"/><text x="200" y="155" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#ffffff" font-weight="bold">${label}</text></svg>`,
    )
  );
}

// The shared form builds image URLs from storage; for the preview we can't
// intercept that, so we instead exercise the *local-file* preview path is not
// possible server-side. existingImages with data-URL paths will 404 and be
// marked broken — to show real thumbnails, replace storage_path with real ones.
export default function EditListingPreviewPage() {
  return (
    <Suspense fallback={null}>
      <ListingForm
        initial={{
          id: "preview-listing",
          title: "book",
          description:
            "Used for one semester, all pages intact. Good for CCS3200 reading.",
          category: "Books",
          price_note: "RM2/day",
          contact_method: "whatsapp",
          contact_value: "",
        }}
        existingImages={[]}
      />
    </Suspense>
  );
}

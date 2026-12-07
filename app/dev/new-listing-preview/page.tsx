import { Suspense } from "react";
import NewListingForm from "@/app/listings/new/page";

/**
 * Dev-only preview of the create-listing form ("List an item" screen).
 * Renders the exact same component as app/listings/new/page.tsx without
 * requiring sign-in. Submitting here will fail without Supabase env vars.
 */
export default function NewListingPreviewPage() {
  return (
    <Suspense fallback={null}>
      <NewListingForm />
    </Suspense>
  );
}

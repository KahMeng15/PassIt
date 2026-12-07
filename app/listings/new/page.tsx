"use client";

import { Suspense } from "react";
import ListingForm from "@/components/listings/listing-form";

/**
 * Create-listing page — Milestone 3 (Sarah).
 * Thin wrapper around the shared ListingForm in create mode.
 * ListingForm reads useSearchParams(), so it must sit inside a Suspense
 * boundary for static prerendering.
 */
export default function NewListingPage() {
  return (
    <Suspense fallback={null}>
      <ListingForm />
    </Suspense>
  );
}

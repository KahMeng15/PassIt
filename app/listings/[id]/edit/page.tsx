import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Edit-listing page — Milestone 3 (Sarah).
 * Currently a stub: fetches the listing and shows TODOs.
 * TODO: reuse the NewListingPage form as a shared <ListingForm> component
 * (components/listings/ListingForm.tsx) with initial values + update mutation.
 */
export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: listing } = await supabase
    .from("listings")
    .select(
      "id, owner_id, title, description, category, price_note, contact_method, status, unavailable_until, created_at",
    )
    .eq("id", id)
    .single();

  if (!listing) notFound();

  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <h1>Edit: {listing.title}</h1>
      <p style={{ color: "var(--muted)" }}>
        Stub — build the edit form here (Milestone 3, Sarah). Suggested approach: extract the
        form from <code>app/listings/new/page.tsx</code> into{" "}
        <code>components/listings/ListingForm.tsx</code> and pass the existing values in.
      </p>
      <Link href={`/listings/${id}`} className="button secondary">
        Back to listing
      </Link>
    </div>
  );
}

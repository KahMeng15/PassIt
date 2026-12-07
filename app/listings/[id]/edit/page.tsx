import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ListingForm, {
  type EditableListing,
} from "@/components/listings/listing-form";

/**
 * Edit-listing page — Milestone 3 (Sarah).
 * Owners only: fetches the listing server-side, verifies ownership (the
 * client-side update would be blocked by RLS anyway, but failing fast with a
 * redirect is friendlier), then renders the shared ListingForm with the
 * current values and images.
 */
export default async function EditListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // NOTE: no select("*") — contact_value is column-revoked (0003), so * fails.
  // contact_value must stay out of the select: the edit form treats empty as
  // "leave unchanged". (The type below includes it only for that fallback.)
  const { data: listing } = await supabase
    .from("listings")
    .select(
      "id, owner_id, title, description, category, price_note, contact_method, status, unavailable_until, created_at, listing_images(id, storage_path, sort_order)",
    )
    .eq("id", id)
    .single();

  if (!listing) notFound();

  const l = listing as unknown as {
    id: string;
    owner_id: string;
    title: string;
    description: string;
    category: string | null;
    price_note: string | null;
    contact_method: EditableListing["contact_method"];
    contact_value: string;
    listing_images?: { id: string; storage_path: string; sort_order: number }[];
  };

  if (l.owner_id !== user.id) {
    // Not the owner — RLS would block the update; send them to the listing
    redirect(`/listings/${id}`);
  }

  const initial: EditableListing = {
    id: l.id,
    title: l.title,
    description: l.description,
    category: l.category,
    price_note: l.price_note ?? "",
    contact_method: l.contact_method,
    // contact_value is column-restricted for reads; empty means "leave it
    // unchanged unless the owner types a new one"
    contact_value: l.contact_value ?? "",
  };

  const existingImages = (l.listing_images ?? [])
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => ({
      id: img.id,
      storage_path: img.storage_path,
      sort_order: img.sort_order,
    }));

  return (
    <ListingForm
      initial={initial}
      existingImages={existingImages}
      fromMyListings={
        from === "my-listings" || from === "profile" ? from : undefined
      }
    />
  );
}

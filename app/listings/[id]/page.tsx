import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { storagePublicUrl } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";

/**
 * Item detail page — Milestone 4 (Sarah).
 * Image gallery + "Contact lender" deep links (wa.me / sms: / t.me / mailto).
 * TODO: replace the stacked images with a swipeable gallery; handle missing images.
 */
export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: listing } = await supabase
    .from("listings")
    .select("*, listing_images(storage_path, sort_order)")
    .eq("id", id)
    .single();

  if (!listing) notFound();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  // Without generated DB types the row is loosely typed; this documents the
  // expected shape until `npm run db:types` produces real ones.
  const l = listing as unknown as {
    title: string;
    description: string;
    price_note: string | null;
    contact_method: ContactMethod;
    listing_images?: { id: string; storage_path: string; sort_order: number }[];
  };
  const images: { id: string; storage_path: string; sort_order: number }[] = (
    l.listing_images ?? []
  ).sort((a, b) => a.sort_order - b.sort_order);

  // contact_value is never readable by clients (column-level grant in the
  // schema). The href comes from the listing_contact_href RPC, which returns
  // only the deep link — the raw number/handle never reaches the browser.
  const { data: contactHrefData } = await supabase.rpc("listing_contact_href", {
    listing_id: id,
  });
  const contactHref: string =
    (contactHrefData as string | null) ?? `/?contact=${listing.id}`;

  return (
    <article style={{ maxWidth: 720, margin: "0 auto" }}>
      {images.map((img) => (
        <img
          key={img.id}
          src={storagePublicUrl(supabaseUrl, img.storage_path)}
          alt={l.title}
          style={{ width: "100%", borderRadius: "0.75rem", marginBottom: "0.5rem" }}
        />
      ))}

      <h1>{l.title}</h1>
      <p style={{ color: "var(--muted)" }}>{l.price_note ?? "Contact for price"}</p>
      <p>{l.description}</p>

      <a className="button" href={contactHref}>
        Contact lender
      </a>
    </article>
  );
}

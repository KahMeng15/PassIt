import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CONTACT_METHODS, storagePublicUrl } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";
import { ImageGallery } from "@/components/image-gallery";
import { FavouriteButton } from "@/components/favourite-button";

/**
 * Item detail page — Milestone 4 (Sarah).
 * Layout follows the wireframe "Borrower's POV" screen: nested white card with
 * owner row, photo, spec rows, like button, and a black "TEXT ME" pill button.
 * The contact href comes from the listing_contact_href RPC — see note below.
 */
export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: listing } = await supabase
    .from("listings")
    .select(
      // No select("*") — contact_value is column-revoked (0003), so * fails.
      "id, owner_id, title, description, category, price_note, contact_method, status, updated_at, listing_images(storage_path, sort_order), profiles!listings_owner_id_fkey(full_name, avatar_url)",
    )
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
    category: string | null;
    contact_method: ContactMethod;
    updated_at: string;
    profiles?: { full_name: string | null; avatar_url: string | null } | null;
    listing_images?: { id: string; storage_path: string; sort_order: number }[];
  };
  const images = (l.listing_images ?? [])
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => ({ id: img.id, url: storagePublicUrl(supabaseUrl, img.storage_path) }));

  const contactLabel =
    CONTACT_METHODS.find((m) => m.value === l.contact_method)?.label ?? "Message";
  const ownerName = l.profiles?.full_name ?? "User";
  const updatedAt = new Date(l.updated_at).toLocaleDateString("en-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  // contact_value is never readable by clients (column-level grant in the
  // schema). The href comes from the listing_contact_href RPC, which returns
  // only the deep link — the raw number/handle never reaches the browser.
  const { data: contactHrefData } = await supabase.rpc("listing_contact_href", {
    listing_id: id,
  });
  const contactHref: string =
    (contactHrefData as string | null) ?? `/?contact=${listing.id}`;

  // Like state + count. Favourites rows are private (RLS); the public count
  // comes from the listing_like_counts RPC added in 0004_favourites.sql.
  const [{ data: favRow }, { data: countRows }] = await Promise.all([
    user
      ? supabase
          .from("favourites")
          .select("listing_id")
          .eq("user_id", user.id)
          .eq("listing_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null } as { data: null }),
    supabase.rpc("listing_like_counts", { listing_ids: [id] }),
  ]);
  const liked = Boolean(favRow);
  const likeCount =
    (countRows as Array<{ listing_id: string; like_count: number }> | null)?.[0]
      ?.like_count ?? 0;

  return (
    <div className="detail-card">
      <div className="owner-row">
        {l.profiles?.avatar_url ? (
          <img className="avatar-circle" src={l.profiles.avatar_url} alt={ownerName} />
        ) : (
          <span className="avatar-circle" />
        )}
        <div>
          <p className="owner-name">{ownerName}</p>
          <p className="owner-sub">Update last: {updatedAt}</p>
        </div>
      </div>

      <ImageGallery images={images} alt={l.title} />

      <h1 style={{ fontSize: "1.2rem", margin: "0 0 0.75rem" }}>{l.title}</h1>

      <div className="spec-row">
        <span className="spec-label">Category:</span>
        <span>{l.category ?? "—"}</span>
      </div>
      <div className="spec-row">
        <span className="spec-label">Block:</span>
        <span>—</span>
      </div>
      <div className="spec-row">
        <span className="spec-label">Renting Fees:</span>
        <span>{l.price_note ?? "RM 0/day"}</span>
      </div>
      <div className="spec-row">
        <span className="spec-label">Date availability:</span>
        <span>—</span>
      </div>

      {l.description && (
        <p style={{ whiteSpace: "pre-wrap", marginTop: "1rem" }}>{l.description}</p>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "1.25rem" }}>
        <FavouriteButton
          listingId={listing.id}
          liked={liked}
          count={likeCount}
          signedIn={Boolean(user)}
        />
        <a
          className="button block"
          href={contactHref}
          target="_blank"
          rel="noopener noreferrer"
          style={{ flex: 1, margin: 0 }}
        >
          TEXT ME{contactLabel !== "Message" ? ` (${contactLabel})` : ""}
        </a>
      </div>
    </div>
  );
}

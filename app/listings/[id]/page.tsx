import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { storagePublicUrl } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";
import { ImageGallery } from "@/components/image-gallery";
import BackButton from "@/components/back-button";
import { ContactIcon } from "@/components/contact-icon";
import LikeButton from "@/components/like-button";

/**
 * Item detail page — Milestone 4 (Sarah).
 * Layout follows the wireframe "Borrower's POV" screen: nested white card with
 * owner row, photo, spec rows, like button, and a black "TEXT ME" pill button.
 * The contact href comes from the listing_contact_href RPC — see note below.
 */
export default async function ListingDetailPage({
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
  const isAuthenticated = !!user;

  // The owner's block is fetched only for authenticated viewers — the schema
  // grants SELECT on profiles.block to authenticated users only (0002), so
  // anon requests physically cannot read it. Selecting it signed-out would
  // error, hence the conditional select string.
  const ownerFields = isAuthenticated
    ? "full_name, avatar_url, college, block"
    : "full_name, avatar_url, college";

  const { data: listing } = await supabase
    .from("listings")
    .select(
      // No select("*") — contact_value is column-revoked (0003), so * fails.
      `id, owner_id, title, description, category, price_note, contact_method, status, updated_at, listing_images(storage_path, sort_order), profiles!listings_owner_id_fkey(${ownerFields})`,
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
    profiles?: {
      full_name: string | null;
      avatar_url: string | null;
      college: string | null;
      block?: string | null;
    } | null;
    listing_images?: { id: string; storage_path: string; sort_order: number }[];
  };
  const images = (l.listing_images ?? [])
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => ({
      id: img.id,
      url: storagePublicUrl(supabaseUrl, img.storage_path),
    }));

  const ownerName = l.profiles?.full_name ?? "User";
  const ownerCollege = l.profiles?.college;
  // Block is private-ish: shown only to signed-in users (see select above).
  const ownerBlock = isAuthenticated ? (l.profiles?.block ?? null) : null;

  // Likes: total count + whether the signed-in user already liked it.
  const { count: likeCount } = await supabase
    .from("listing_likes")
    .select("*", { count: "exact", head: true })
    .eq("listing_id", id);

  const { user: viewer } = await getSession();
  let viewerLiked = false;
  if (viewer) {
    const { data: existingLike } = await supabase
      .from("listing_likes")
      .select("id")
      .eq("listing_id", id)
      .eq("user_id", viewer.id)
      .maybeSingle();
    viewerLiked = !!existingLike;
  }
  const isOwnListing =
    viewer?.id === (listing as { owner_id?: string }).owner_id;

  // contact_value is never readable by clients (column-level grant in the
  // schema). The href comes from the listing_contact_href RPC, which returns
  // only the deep link — the raw number/handle never reaches the browser.
  // Signed-out visitors must not be able to reach the owner: don't call the
  // RPC at all (the schema grants anon execute, but the UI gates it), and
  // render the button as a "sign in first" link instead.
  let contactHref: string | null = null;
  if (isAuthenticated) {
    const { data: contactHrefData } = await supabase.rpc(
      "listing_contact_href",
      {
        listing_id: id,
      },
    );
    contactHref = (contactHrefData as string | null) ?? null;
  }

  return (
    <div className="detail-card">
      <div className="owner-row">
        {/* Back goes to where the user came from: My Likes (liked page),
            My Listings, or the browse feed — based on the ?from marker. */}
        <BackButton
          ariaLabel={
            from === "my-listings"
              ? "Back to My Listings"
              : from === "profile"
                ? "Back to profile"
                : from === "liked"
                  ? "Back to My Likes"
                  : "Back to main page"
          }
          to={
            from === "my-listings"
              ? "/my-listings"
              : from === "profile"
                ? "/profile"
                : from === "liked"
                  ? "/profile/liked"
                  : "/"
          }
        />
        {l.profiles?.avatar_url ? (
          <img
            className="avatar-circle"
            src={l.profiles.avatar_url}
            alt={ownerName}
          />
        ) : (
          <span className="avatar-circle">
            <span className="avatar-initial">
              {ownerName.charAt(0).toUpperCase()}
            </span>
          </span>
        )}
        <div>
          <p className="owner-name">{ownerName}</p>
        </div>
      </div>

      <ImageGallery images={images} alt={l.title} />

      {/* Item name + like heart share one line: name left, heart right.
          On your own listing the heart is read-only — you see the count
          but can't like your own item. */}
      <div className="detail-title-row">
        <h1 style={{ fontSize: "1.2rem", margin: 0 }}>{l.title}</h1>
        {isOwnListing || !viewer ? (
          <span
            className="like-count-display"
            title={`${likeCount ?? 0} like(s) for this item`}
          >
            <svg
              className="like-heart"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
            {likeCount ?? 0}
          </span>
        ) : (
          <LikeButton
            listingId={id}
            initialLiked={viewerLiked}
            initialCount={likeCount ?? 0}
          />
        )}
      </div>
      {/* Location line under the item name, same style as the browse feed.
          Block is auth-only — see the select above. */}
      {(ownerCollege || ownerBlock) && (
        <p className="card-meta card-college" style={{ marginTop: "-0.15rem" }}>
          <svg
            className="college-pin"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {[ownerBlock, ownerCollege].filter(Boolean).join(", ")}
        </p>
      )}
      <div style={{ height: "0.75rem" }} />

      <div className="spec-row">
        <span className="spec-label">Category:</span>
        <span>{l.category ?? "—"}</span>
      </div>
      <div className="spec-row">
        <span className="spec-label">Renting Fees:</span>
        <span>{l.price_note ?? "RM 0/day"}</span>
      </div>

      {/* Description sits right under the item info. */}
      {l.description && (
        <p style={{ whiteSpace: "pre-wrap", marginTop: "1rem" }}>
          {l.description}
        </p>
      )}

      {/* The college/block info lives inside the contact button below (see
          contact-line). Block stays auth-only — see the select above. */}

      {isAuthenticated ? (
        <a
          className="button block contact-button"
          href={contactHref ?? `/?contact=${listing.id}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ marginTop: "1.25rem" }}
        >
          <span className="contact-button-inner">
            <ContactIcon method={l.contact_method} />
            Text Me
          </span>
        </a>
      ) : (
        // Signed-out: send to login (which routes to signup for new users),
        // remembering this page so we come straight back after auth.
        <a
          className="button block contact-button"
          href={`/login?next=${encodeURIComponent(`/listings/${id}`)}`}
          style={{ marginTop: "1.25rem" }}
        >
          <span className="contact-button-inner">
            <ContactIcon method={l.contact_method} />
            Sign in to contact
          </span>
        </a>
      )}
    </div>
  );
}

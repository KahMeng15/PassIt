import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CONTACT_METHODS, storagePublicUrl } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";
import { FavouriteButton } from "@/components/favourite-button";

/**
 * Home feed — browse available items with search & filters.
 * Milestone 4 (Sarah: UI / Qaiyyum: queries & filters).
 * Search matches title/description; filters by category and contact method.
 * Layout follows the wireframe "Main Page" screen.
 */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; contact?: string }>;
}) {
  const { q, category, contact } = await searchParams;
  const query = q?.trim() ?? "";
  const contactFilter = CONTACT_METHODS.some((m) => m.value === contact)
    ? (contact as ContactMethod)
    : null;

  const supabase = await createClient();

  // NOTE: no select("*") — contact_value is column-revoked (0003), so * fails.
  let builder = supabase
    .from("listings")
    .select(
      "id, owner_id, title, description, category, price_note, contact_method, status, created_at, listing_images(storage_path, sort_order)",
    )
    .eq("status", "available")
    .order("created_at", { ascending: false })
    .limit(50);

  if (query) {
    builder = builder.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
  }
  if (category) {
    builder = builder.eq("category", category);
  }
  if (contactFilter) {
    builder = builder.eq("contact_method", contactFilter);
  }

  const { data: listings } = await builder;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  // Favourites: the viewer's liked listing ids + public like counts for the
  // feed. Rows are private (RLS); counts come via the 0004 RPC.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let likedIds: string[] = [];
  if (user && listings?.length) {
    const { data: favs } = await supabase
      .from("favourites")
      .select("listing_id")
      .eq("user_id", user.id);
    likedIds = (favs ?? []).map((f) => f.listing_id);
  }
  const { data: countRows } = await supabase.rpc("listing_like_counts", {
    listing_ids: (listings ?? []).map((l) => l.id),
  });
  const likeCounts = new Map(
    ((countRows ?? []) as Array<{ listing_id: string; like_count: number }>).map(
      (r) => [r.listing_id, r.like_count],
    ),
  );

  return (
    <div>
      <div className="page-head">
        <h1>Borrow instead of buy</h1>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Link
            href="/colleges"
            className="button secondary"
            style={{ padding: "0.45rem 0.9rem", fontSize: "0.85rem" }}
          >
            Colleges
          </Link>
          <Link href="/profile" aria-label="Your profile">
            <span className="avatar-circle" />
          </Link>
        </div>
      </div>
      <p style={{ color: "var(--muted)", marginTop: 0, marginBottom: "1.25rem" }}>
        Items UPM students are lending out right now. Need something only once? Borrow it.
      </p>

      <form method="GET">
        <div className="search-bar">
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search items…"
            aria-label="Search items"
          />
          {contactFilter && <input type="hidden" name="contact" value={contactFilter} />}
          <button className="search-icon-button" type="submit" aria-label="Search">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </button>
        </div>
        <div className="filter-bar">
          <select name="category" defaultValue={category ?? ""} aria-label="Category">
            <option value="">All categories</option>
            <option value="shirts">Shirts &amp; uniforms</option>
            <option value="electronics">Electronics</option>
            <option value="gear">Tripods &amp; mics</option>
            <option value="books">Books</option>
            <option value="sports">Sports gear</option>
            <option value="other">Other</option>
          </select>
          <select name="contact" defaultValue={contactFilter ?? ""} aria-label="Contact method">
            <option value="">All contact methods</option>
            {CONTACT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <button className="button outline" type="submit">
            Filter
          </button>
          {(query || category || contactFilter) && (
            <Link href="/" className="button outline">
              Clear
            </Link>
          )}
        </div>
      </form>

      <Link href="/listings/new" className="button block" style={{ marginBottom: "1.5rem" }}>
        + List an item
      </Link>

      {!listings?.length ? (
        <div className="empty-state">
          <p>
            {query || category || contactFilter
              ? "No items match your search. Try different keywords or filters."
              : "No items listed yet. Be the first to list one!"}
          </p>
        </div>
      ) : (
        <div className="card-grid">
          {listings.map((listing) => {
            const cover = listing.listing_images?.[0]?.storage_path;
            return (
              <div key={listing.id} className="card">
                <FavouriteButton
                  listingId={listing.id}
                  liked={likedIds.includes(listing.id)}
                  count={likeCounts.get(listing.id) ?? 0}
                  signedIn={Boolean(user)}
                />
                <Link href={`/listings/${listing.id}`} className="card-link">
                  {cover ? (
                    <img src={storagePublicUrl(supabaseUrl, cover)} alt={listing.title} />
                  ) : (
                    <div className="photo-placeholder">No photo</div>
                  )}
                  <div className="card-body">
                    <p className="card-title">{listing.title}</p>
                    <p className="card-meta">
                      {listing.price_note ?? "Contact for price"} ·{" "}
                      {listing.contact_method}
                    </p>
                    <div className="card-meta-line" />
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

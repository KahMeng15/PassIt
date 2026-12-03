import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { storagePublicUrl, CONTACT_METHODS } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";

/**
 * Home feed — browse available items with search and filters.
 */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; contact?: string }>;
}) {
  const { q, category, contact } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("listings")
    .select("*, listing_images(storage_path, sort_order)")
    .eq("status", "available")
    .order("created_at", { ascending: false })
    .limit(50);

  if (q) {
    query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  }
  if (category) {
    query = query.eq("category", category);
  }
  if (contact) {
    query = query.eq("contact_method", contact);
  }

  const { data: listings } = await query;

  return (
    <div>
      <section style={{ marginBottom: "2rem" }}>
        <h1>Borrow instead of buy</h1>
        <p style={{ color: "var(--muted)" }}>
          Items UPM students are lending out right now. Need something only once? Borrow it.
        </p>
        <Link href="/listings/new" className="button">
          + List an item
        </Link>
      </section>

      <form method="get" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "2rem" }}>
        <input
          type="search"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search items…"
          style={{ flex: "1 1 200px" }}
        />
        <select name="category" defaultValue={category ?? ""}>
          <option value="">All categories</option>
          <option value="shirts">Shirts &amp; uniforms</option>
          <option value="electronics">Electronics</option>
          <option value="gear">Tripods &amp; mics</option>
          <option value="books">Books</option>
          <option value="sports">Sports gear</option>
          <option value="other">Other</option>
        </select>
        <select name="contact" defaultValue={contact ?? ""}>
          <option value="">Any contact method</option>
          {CONTACT_METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <button type="submit" className="button secondary">
          Filter
        </button>
      </form>

      {!listings?.length ? (
        <div className="empty-state">
          <p>
            {q || category || contact
              ? "No items match your search."
              : "No items listed yet. Be the first to list one!"}
          </p>
        </div>
      ) : (
        <div className="card-grid">
          {listings.map((listing) => {
            const cover = listing.listing_images?.[0]?.storage_path;
            const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
            return (
              <Link key={listing.id} href={`/listings/${listing.id}`} className="card">
                {cover && (
                  <img src={storagePublicUrl(supabaseUrl, cover)} alt={listing.title} />
                )}
                <div className="card-body">
                  <p className="card-title">{listing.title}</p>
                  <p className="card-meta">
                    {listing.price_note ?? "Contact for price"} ·{" "}
                    {listing.contact_method}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

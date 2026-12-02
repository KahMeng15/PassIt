import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { storagePublicUrl } from "@/lib/constants";

/**
 * Home feed — browse available items.
 * Milestone 4 (Sarah: UI / Qaiyyum: queries & filters).
 * TODO: search box (title/description), filters (category, contact method).
 */
export default async function HomePage() {
  const supabase = await createClient();

  const { data: listings } = await supabase
    .from("listings")
    .select("*, listing_images(storage_path, sort_order)")
    .eq("status", "available")
    .order("created_at", { ascending: false })
    .limit(50);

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

      {!listings?.length ? (
        <div className="empty-state">
          <p>No items listed yet. Be the first to list one!</p>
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

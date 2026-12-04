import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CONTACT_METHODS, storagePublicUrl } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";

/**
 * Home feed — browse available items with search & filters.
 * Milestone 4 (Sarah: UI / Qaiyyum: queries & filters).
 * Search matches title/description; filters by category and contact method.
 * Items are grouped by the OWNER's college (their profile is the source of
 * truth — no college column on listings). Signed-in users default to their
 * own college; `college=all` widens to every college.
 * Layout follows the wireframe "Main Page" screen.
 */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    contact?: string;
    college?: string;
  }>;
}) {
  const { q, category, contact, college } = await searchParams;
  const query = q?.trim() ?? "";
  const contactFilter = CONTACT_METHODS.some((m) => m.value === contact)
    ? (contact as ContactMethod)
    : null;

  const supabase = await createClient();

  // The signed-in user's college powers the "My college" default filter.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let myCollege: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("college")
      .eq("id", user.id)
      .single();
    myCollege = (profile?.college as string | null) ?? null;
  }

  // Filter states: "mine" (default when the user has a college) or "all".
  const showAllColleges = college === "all" || !myCollege;
  const activeCollege = showAllColleges ? null : myCollege;

  let builder = supabase
    .from("listings")
    .select(
      "*, listing_images(storage_path, sort_order), profiles!listings_owner_id_fkey(college)",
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
  if (activeCollege) {
    builder = builder.eq("profiles.college", activeCollege);
  }

  const { data: listings } = await builder;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  // Preserve the other filters when toggling the college chip
  const keepParams = (nextCollege: "all" | "mine") => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (category) params.set("category", category);
    if (contactFilter) params.set("contact", contactFilter);
    if (nextCollege === "all") params.set("college", "all");
    return `/${params.size ? `?${params}` : ""}`;
  };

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

      {/* College scope chips — only meaningful once we know the user's college */}
      {myCollege && (
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
          <Link
            href={keepParams("mine")}
            className={`button outline${!showAllColleges ? " chip-active" : ""}`}
          >
            🏠 My college
          </Link>
          <Link
            href={keepParams("all")}
            className={`button outline${showAllColleges ? " chip-active" : ""}`}
          >
            🌏 All colleges
          </Link>
        </div>
      )}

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
          {category && <input type="hidden" name="category" value={category} />}
          {showAllColleges && <input type="hidden" name="college" value="all" />}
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
          {showAllColleges && <input type="hidden" name="college" value="all" />}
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

      {activeCollege && (
        <p style={{ color: "var(--muted)", fontSize: "0.85rem", margin: "0 0 1rem" }}>
          Showing items from <strong>{activeCollege}</strong>
        </p>
      )}

      <Link href="/listings/new" className="button block" style={{ marginBottom: "1.5rem" }}>
        + List an item
      </Link>

      {!listings?.length ? (
        <div className="empty-state">
          <p>
            {query || category || contactFilter || activeCollege
              ? activeCollege
                ? `No items in ${activeCollege} right now — try "All colleges".`
                : "No items match your search. Try different keywords or filters."
              : "No items listed yet. Be the first to list one!"}
          </p>
        </div>
      ) : (
        <div className="card-grid">
          {listings.map((listing) => {
            const cover = listing.listing_images?.[0]?.storage_path;
            const ownerCollege = (listing.profiles as { college: string | null } | null)
              ?.college;
            return (
              <Link key={listing.id} href={`/listings/${listing.id}`} className="card">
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
                  {ownerCollege && (
                    <p className="card-meta">📍 {ownerCollege}</p>
                  )}
                  <div className="card-meta-line" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

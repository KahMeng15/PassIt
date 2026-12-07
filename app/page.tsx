import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_OPTIONS, storagePublicUrl } from "@/lib/constants";
import FilterPanel from "@/components/feed-filter-panel";
import PerPageSelect from "@/components/per-page-select";
import LikeButton from "@/components/like-button";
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
    rent?: string;
    page?: string;
    per?: string;
  }>;
}) {
  const { q, category, contact, college, rent, page, per } = await searchParams;
  const query = q?.trim() ?? "";

  // Multi-select params are comma-separated (category=Clothing,Books).
  // Values are validated against the known lists to keep the query safe.
  const VALID_CATEGORIES: string[] = [...CATEGORY_OPTIONS];
  const VALID_CONTACTS: ContactMethod[] = [
    "whatsapp",
    "sms",
    "telegram",
    "email",
  ];
  const categoryFilter = category
    ? category
        .split(",")
        .map((c) => c.trim())
        .filter((c) => VALID_CATEGORIES.includes(c))
    : [];
  const contactFilter = contact
    ? contact
        .split(",")
        .map((c) => c.trim())
        .filter((c): c is ContactMethod =>
          VALID_CONTACTS.includes(c as ContactMethod),
        )
    : [];
  // Renting method: "free" = no cost (free-text price note says free/0/FOC),
  // "paid" = anything else. Validated to those two values.
  const VALID_RENT = ["free", "paid"];
  const rentFilter = rent
    ? rent
        .split(",")
        .map((r) => r.trim())
        .filter((r) => VALID_RENT.includes(r))
    : [];

  const supabase = await createClient();

  // Pagination: ?per=10|25|50|100 picks the page size (default 25),
  // ?page=1,2,3… picks the page (default 1). Invalid values fall back.
  const PER_PAGE_OPTIONS = [10, 25, 50, 100];
  const perPage = PER_PAGE_OPTIONS.includes(Number(per)) ? Number(per) : 25;
  const pageNum = Number(page) >= 1 ? Number(page) : 1;
  const from = (pageNum - 1) * perPage;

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

  // Filter states:
  // - ?college=all → every college
  // - ?college=kc,k14,… → the specific colleges picked on /colleges
  // - no param → "mine" (the signed-in user's college), when they have one
  const COLLEGE_ID_TO_NAME: Record<string, string> = {
    kc: "Chancellor College (KC)",
    kosass: "Sultan Alaeddin Suleiman Shah College (KOSASS)",
    kpz: "Pendeta Za'ba College (KPZ)",
    ktdi: "Tun Dr Ismail College (KTDI)",
    k10: "Tenth College (K10)",
    k12: "Twelfth College (K12)",
    k14: "Fourteenth College (K14)",
    ktag: "Aishah Ghani College (KTAG)",
    kmb: "Mustaffa Babjee College (KMB)",
    upms: "Sri Rajang College (UPMS, Bintulu Campus)",
  };
  const collegeParamIds =
    college && college !== "all"
      ? college
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c in COLLEGE_ID_TO_NAME)
      : [];
  const collegeIds = collegeParamIds.map((c) => COLLEGE_ID_TO_NAME[c]);
  const showAllColleges = college === "all" || !myCollege;
  const showSpecific = collegeIds.length > 0;
  const activeCollege = showAllColleges ? null : myCollege;
  // Display label: the picked colleges (or the user's own) — never shown for all
  const scopeLabel = showSpecific ? collegeIds.join(", ") : activeCollege;

  // When a college scope is active we switch the owner embed to !inner, so
  // listings whose owner has no resolvable college (missing profile, wiped
  // data) are EXCLUDED instead of leaking through the filter.
  const collegeScoped = showSpecific || Boolean(activeCollege);
  // block is granted to authenticated users only (schema 0002) — selecting it
  // signed-out would error the whole feed, hence the conditional select.
  // When a college filter is active, join profiles with !inner so the filter
  // excludes non-matching rows instead of returning them with profiles: null
  // (a filter on a left-embedded resource nulls the embed on non-matching
  // rows, which made every foreign-college card lose its location pin).
  const collegeFilterActive = showSpecific || !!activeCollege;
  const embedHint = collegeFilterActive ? "profiles!inner" : "profiles";
  const ownerFields = user ? "college, block" : "college";
  const ownerEmbed = collegeScoped
    ? `owner:profiles!listings_owner_id_fkey!inner(${ownerFields})`
    : `profiles!listings_owner_id_fkey(${ownerFields})`;
  let builder = supabase
    .from("listings")
    .select(
      `id, owner_id, title, description, category, price_note, contact_method, status, created_at, listing_images(storage_path, sort_order), ${ownerEmbed}`,
      { count: "exact" },
    )
    .eq("status", "available")
    .order("created_at", { ascending: false })
    .range(from, from + perPage - 1);

  if (query) {
    builder = builder.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
  }
  if (categoryFilter.length) {
    builder = builder.in("category", categoryFilter);
  }
  if (contactFilter.length) {
    builder = builder.in("contact_method", contactFilter);
  }
  if (showSpecific) {
    // The select used the "owner" alias, so the filter path uses it too
    builder = builder.in("owner.college", collegeIds);
  } else if (activeCollege) {
    builder = builder.eq("owner.college", activeCollege);
  }

  const { data: listings, count } = await builder;
  // The select has no generated types; cast so normalization can spread it.
  const listingRows = (listings ?? []) as unknown as Array<
    {
      id: string;
      title: string;
      price_note: string | null;
      contact_method: string;
      listing_images?: { storage_path: string; sort_order: number }[];
      profiles?: unknown;
      owner?: unknown;
      owner_id?: string;
    } & Record<string, unknown>
  >;
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (categoryFilter.length) params.set("category", categoryFilter.join(","));
    if (contactFilter.length) params.set("contact", contactFilter.join(","));
    if (rentFilter.length) params.set("rent", rentFilter.join(","));
    if (showSpecific) params.set("college", collegeParamIds.join(","));
    else if (showAllColleges) params.set("college", "all");
    if (perPage !== 25) params.set("per", String(perPage));
    params.set("page", String(n));
    return `/?${params.toString()}`;
  };
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  // The owner embed is aliased "owner" when college-scoped (!inner) and
  // "profiles" otherwise — normalize so the renderer has one shape.
  const normalized = listingRows.map((l) => ({
    ...l,
    profiles: l.owner ?? l.profiles,
  }));

  // Renting-method filter: price_note is free text ("free", "RM5/day", …),
  // so Free vs Paid is classified from the text — "free" matches notes that
  // contain free/FOC/或 RM0-style mentions; everything else counts as paid.
  const isFreePrice = (note: string | null) => {
    if (!note) return false;
    const s = note.toLowerCase();
    if (/rm\s*0+(\.0+)?\b/.test(s)) return true; // "RM 0", "RM0.00", "RM 000"
    return /\b(free|foc|no charge|no cost)\b/.test(s);
  };
  const filteredListings = rentFilter.length
    ? normalized.filter((l) =>
        rentFilter.includes(isFreePrice(l.price_note) ? "free" : "paid"),
      )
    : normalized;

  // Like counts per listing for the feed cards. One grouped query; the
  // viewer's own likes are marked so their hearts start filled.
  const feedIds = filteredListings.map((l) => l.id);
  const likeCounts = new Map<string, number>();
  const likedByMe = new Set<string>();
  if (feedIds.length) {
    const { data: likeRows } = await supabase
      .from("listing_likes")
      .select("listing_id, user_id")
      .in("listing_id", feedIds);
    for (const row of (likeRows ?? []) as {
      listing_id: string;
      user_id: string;
    }[]) {
      likeCounts.set(row.listing_id, (likeCounts.get(row.listing_id) ?? 0) + 1);
      if (user && row.user_id === user.id) likedByMe.add(row.listing_id);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <h1>Browse Items</h1>
          <p className="page-subhead">{scopeLabel ?? "All colleges"}</p>
        </div>
        {/* Desktop: pill button beside the heading; hidden on mobile (block button below) */}
        <Link
          href="/listings/new"
          className="list-item-pill"
          aria-label="List an item"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
          List an item
        </Link>
      </div>

      <form method="GET">
        <div className="search-bar">
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search items…"
            aria-label="Search items"
          />
          {/* Burger filter button sits between input and search circle */}
          <FilterPanel
            hasCollege={Boolean(myCollege)}
            current={{
              q: query,
              category: categoryFilter,
              contact: contactFilter,
              rent: rentFilter,
              college: showSpecific
                ? "picked"
                : showAllColleges
                  ? "all"
                  : "mine",
              pickedColleges: collegeParamIds,
            }}
          />
          {contactFilter.length > 0 && (
            <input
              type="hidden"
              name="contact"
              value={contactFilter.join(",")}
            />
          )}
          {categoryFilter.length > 0 && (
            <input
              type="hidden"
              name="category"
              value={categoryFilter.join(",")}
            />
          )}
          {rentFilter.length > 0 && (
            <input type="hidden" name="rent" value={rentFilter.join(",")} />
          )}
          {showAllColleges && (
            <input type="hidden" name="college" value="all" />
          )}
          {perPage !== 25 && (
            <input type="hidden" name="per" value={String(perPage)} />
          )}
          <button
            className="search-icon-button"
            type="submit"
            aria-label="Search"
          >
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
      </form>

      <Link
        href="/listings/new"
        className="button block list-item-block"
        style={{ marginBottom: "1.5rem" }}
      >
        + List an item
      </Link>

      {!filteredListings.length ? (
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
          {filteredListings.map((listing) => {
            const cover = listing.listing_images?.[0]?.storage_path;
            const ownerProfile = listing.profiles as unknown as {
              college: string | null;
              block: string | null;
            } | null;
            const ownerCollege = ownerProfile?.college;
            const ownerBlock = ownerProfile?.block;
            const isOwn =
              user?.id === (listing as { owner_id?: string }).owner_id;
            // Capitalize the free-text renting type ("free" → "Free")
            const rentLabel = listing.price_note
              ? listing.price_note.charAt(0).toUpperCase() +
                listing.price_note.slice(1)
              : "Contact for price";
            return (
              <div key={listing.id} className="card">
                <Link
                  href={`/listings/${listing.id}`}
                  className="card-photo-link"
                >
                  {cover ? (
                    <img
                      src={storagePublicUrl(supabaseUrl, cover)}
                      alt={listing.title}
                    />
                  ) : (
                    <div className="photo-placeholder">No photo</div>
                  )}
                </Link>
                <div className="card-body">
                  <div className="listing-title-row">
                    <p className="card-title">{listing.title}</p>
                    {/* Heart hidden on your own listing (no self-liking) */}
                    {!isOwn && user && (
                      <LikeButton
                        listingId={listing.id}
                        initialLiked={likedByMe.has(listing.id)}
                        initialCount={likeCounts.get(listing.id) ?? 0}
                        size="sm"
                      />
                    )}
                  </div>
                  <p className="card-meta">{rentLabel}</p>
                  {(ownerCollege || ownerBlock) && (
                    <p className="card-meta card-college">
                      {/* Map-pin icon instead of an emoji */}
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
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination bar: prev/next + page numbers + per-page selector */}
      {totalPages > 1 && (
        <nav className="pagination" aria-label="Pagination">
          {pageNum > 1 && (
            <Link href={pageHref(pageNum - 1)} rel="prev">
              ← Previous
            </Link>
          )}
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={pageHref(n)}
              aria-current={n === pageNum ? "page" : undefined}
              className={n === pageNum ? "page-active" : undefined}
            >
              {n}
            </Link>
          ))}
          {pageNum < totalPages && (
            <Link href={pageHref(pageNum + 1)} rel="next">
              Next →
            </Link>
          )}
          <span style={{ marginLeft: "auto", color: "var(--muted)" }}>
            {total} item{total === 1 ? "" : "s"}
          </span>
        </nav>
      )}

      <form method="GET" className="per-page-form">
        {query && <input type="hidden" name="q" value={query} />}
        {categoryFilter.length > 0 && (
          <input
            type="hidden"
            name="category"
            value={categoryFilter.join(",")}
          />
        )}
        {contactFilter.length > 0 && (
          <input type="hidden" name="contact" value={contactFilter.join(",")} />
        )}
        {rentFilter.length > 0 && (
          <input type="hidden" name="rent" value={rentFilter.join(",")} />
        )}
        {showSpecific && (
          <input
            type="hidden"
            name="college"
            value={collegeParamIds.join(",")}
          />
        )}
        {showAllColleges && <input type="hidden" name="college" value="all" />}
        <label htmlFor="per">Items per page</label>
        <PerPageSelect options={PER_PAGE_OPTIONS} current={perPage} />
      </form>
    </div>
  );
}

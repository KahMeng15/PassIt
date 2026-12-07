import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { storagePublicUrl } from "@/lib/constants";
import MyListingsView from "@/components/my-listings-view";

/**
 * My listings — Milestone 5 (Sarah UI / Jana + Qaiyyum: availability).
 * Card layout follows the wireframe "007" screen: photo, item title with
 * the ⋮ edit/delete menu, and the Available switch on the title row —
 * ON = available, OFF = unavailable (with "Unavailable until" date box).
 */
export default async function MyListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;
  const { user, profile } = await getSession();
  if (!user) return null; // middleware already redirects

  const supabase = await createClient();
  const { data: listings } = await supabase
    .from("listings")
    .select(
      "id, owner_id, title, description, category, price_note, contact_method, status, unavailable_until, created_at, listing_images(storage_path, sort_order)",
    )
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const rows = (listings ?? []).map((l) => {
    const r = l as unknown as {
      id: string;
      title: string;
      status: "available" | "unavailable_temp" | "unavailable_perm" | "stale";
      unavailable_until: string | null;
      listing_images?: { storage_path: string; sort_order: number }[];
    };
    return {
      id: r.id,
      title: r.title,
      status: r.status,
      unavailable_until: r.unavailable_until,
      cover: r.listing_images?.[0]?.storage_path ?? null,
    };
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;

  // Like counts per listing, so owners can see how much interest each item
  // has. One grouped query (read-only heart, not a like button — owners
  // can't like their own listings).
  const listingIds = rows.map((r) => r.id);
  const likeCounts = new Map<string, number>();
  if (listingIds.length) {
    const { data: likeRows } = await supabase
      .from("listing_likes")
      .select("listing_id")
      .in("listing_id", listingIds);
    for (const row of (likeRows ?? []) as { listing_id: string }[]) {
      likeCounts.set(row.listing_id, (likeCounts.get(row.listing_id) ?? 0) + 1);
    }
  }

  return (
    <MyListingsView
      rows={rows.map((r) => ({
        id: r.id,
        title: r.title,
        isAvailable: r.status === "available",
        cover: r.cover ?? null,
        status: r.status,
        unavailableUntil: r.unavailable_until,
      }))}
      likeCounts={Object.fromEntries(likeCounts)}
      fromParam={from}
      avatarUrl={profile?.avatar_url ?? null}
      userName={profile?.full_name ?? null}
      supabaseUrl={supabaseUrl}
    />
  );
}

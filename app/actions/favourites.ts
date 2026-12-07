"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Toggle a favourite for the signed-in user. If they already liked the
 * listing it is unliked (delete), otherwise it is liked (insert).
 * RLS in 0004_favourites.sql ensures only own rows are writable.
 */
export async function toggleFavourite(
  listingId: string,
): Promise<{ error: string | null; liked: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not signed in", liked: false };

  const { data: existing } = await supabase
    .from("favourites")
    .select("listing_id")
    .eq("user_id", user.id)
    .eq("listing_id", listingId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("favourites")
      .delete()
      .eq("user_id", user.id)
      .eq("listing_id", listingId);
    if (error) return { error: error.message, liked: true };
    revalidatePath("/");
    revalidatePath("/profile");
    revalidatePath(`/listings/${listingId}`);
    return { error: null, liked: false };
  }

  const { error } = await supabase
    .from("favourites")
    .insert({ user_id: user.id, listing_id: listingId });
  if (error) return { error: error.message, liked: false };
  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath(`/listings/${listingId}`);
  return { error: null, liked: true };
}

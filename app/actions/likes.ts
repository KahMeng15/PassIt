"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Toggle a like on a listing for the signed-in user. Returns the new state
 * so the heart can update immediately; revalidation keeps feeds in sync.
 */
export async function toggleLike(
  listingId: string,
): Promise<{ liked: boolean; error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { liked: false, error: "Not signed in" };

  // Liking your own listing makes no sense on a wishlist — block it here.
  const { data: listing } = await supabase
    .from("listings")
    .select("owner_id")
    .eq("id", listingId)
    .single();
  if (listing?.owner_id === user.id) {
    return { liked: false, error: "You can't like your own listing" };
  }

  // Already liked? Unlike. Otherwise like.
  const { data: existing } = await supabase
    .from("listing_likes")
    .select("id")
    .eq("listing_id", listingId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("listing_likes")
      .delete()
      .eq("id", existing.id);
    if (error) return { liked: true, error: error.message };
    revalidatePath("/");
    revalidatePath("/my-listings");
    return { liked: false, error: null };
  }

  const { error } = await supabase
    .from("listing_likes")
    .insert({ listing_id: listingId, user_id: user.id });
  if (error) return { liked: false, error: error.message };
  revalidatePath("/");
  revalidatePath("/my-listings");
  return { liked: true, error: null };
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ConfirmationResult } from "@/types/database.types";

export async function confirmAvailability(
  listingId: string,
  result: ConfirmationResult,
  unavailableUntil?: string,
): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not signed in" };

  const { error: confirmError } = await supabase
    .from("availability_confirmations")
    .insert({ listing_id: listingId, result });

  if (confirmError) return { error: confirmError.message };

  const status =
    result === "available"
      ? "available"
      : result === "temp"
        ? "unavailable_temp"
        : "unavailable_perm";

  const { error: updateError } = await supabase
    .from("listings")
    .update({
      status,
      unavailable_until: result === "temp" ? (unavailableUntil ?? null) : null,
      last_confirmed_at: new Date().toISOString(),
      last_reminded_at: null,
    })
    .eq("id", listingId)
    .eq("owner_id", user.id);

  if (updateError) return { error: updateError.message };

  revalidatePath("/my-listings");
  revalidatePath("/");
  return { error: null };
}

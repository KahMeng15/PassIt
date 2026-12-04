import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns the signed-in user and their profile row, or null if not signed in.
 * Use in Server Components: `const { user, profile } = await getSession();`
 *
 * Wrapped in React cache() so that multiple callers in the same request
 * (e.g. the root layout and a page both needing it) share one getUser()
 * network call and one profiles query instead of repeating them.
 */
export const getSession = cache(async () => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, profile: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return { user, profile };
});

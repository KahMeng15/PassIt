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
  // Render as signed-out (instead of crashing) when Supabase env vars are
  // not configured — dev previews still render, real pages just show the
  // signed-out header until .env.local is added
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return { user: null, profile: null };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, profile: null };

  // Select only columns granted by the schema: the migration revokes
  // table-level SELECT (phone and block are private), so select("*") would
  // fail with a permission error and silently return a null profile.
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, email, full_name, avatar_url, phone, student_year, faculty, college, block, profile_completed, created_at",
    )
    .eq("id", user.id)
    .single();

  return { user, profile };
});

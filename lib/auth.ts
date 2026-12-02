import { createClient } from "@/lib/supabase/server";

/**
 * Returns the signed-in user and their profile row, or null if not signed in.
 * Use in Server Components: `const { user, profile } = await getSession();`
 */
export async function getSession() {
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
}

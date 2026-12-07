import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client — server-side only, for admin operations like creating
 * the demo user. Never import this in client code; the service-role key
 * bypasses all RLS policies.
 */
export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set — admin operations unavailable.",
    );
  }

  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    // Clear the middleware's profile-completed cache so a different
    // account signing in on this browser gets checked properly.
    document.cookie = "sb-profile-completed=; Max-Age=0; path=/";
    router.push("/browse");
    router.refresh();
  }

  return (
    <button className="button secondary" onClick={handleSignOut}>
      Sign out
    </button>
  );
}

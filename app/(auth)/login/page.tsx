"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const ERROR_MESSAGES: Record<string, string> = {
  not_upm: "Only @upm.edu.my Google accounts can sign in to PassIt.",
  missing_code: "Sign-in was interrupted. Please try again.",
  auth_failed: "Google sign-in failed. Please try again.",
};

/**
 * Sign-in screen — Milestone 2 frontend (Jana).
 * TODO per plan.md: polish error states, "not a UPM email" message, loading state.
 */
export default function LoginPage() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const shownError = error ?? (urlError && ERROR_MESSAGES[urlError]) ?? null;

  async function handleGoogleSignIn() {
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        // Server-side check in the callback also enforces this; the hd param
        // here lets Google pre-filter to UPM accounts only.
        queryParams: { hd: "upm.edu.my" },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
    // On success the browser redirects to /auth/callback.
  }

  return (
    <div style={{ maxWidth: 420, margin: "4rem auto", textAlign: "center" }}>
      <h1>Sign in to PassIt</h1>
      <p style={{ color: "var(--muted)" }}>
        Only UPM student accounts (@upm.edu.my) can sign in.
      </p>

      <button className="button" onClick={handleGoogleSignIn} disabled={loading}>
        {loading ? "Redirecting…" : "Continue with Google"}
      </button>

      {shownError && <p className="error-text" style={{ marginTop: "1rem" }}>{shownError}</p>}
    </div>
  );
}

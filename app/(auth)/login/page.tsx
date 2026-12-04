"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isUpmEmail } from "@/lib/constants";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_domain: "Only @upm.edu.my emails can sign in to PassIt.",
  otp_expired: "That code is invalid or has expired. Request a new one.",
  auth_failed: "Sign-in failed. Please try again.",
  missing_code: "Sign-in was interrupted. Please try again.",
};

type Step = "email" | "otp";

/**
 * Sign-in screen — email OTP only (no passwords to remember).
 * Step 1: user enters their UPM email.
 * Step 2: Supabase emails a 6-digit code; user enters it to finish signing in.
 * Domain gate: client-side check here + server-side re-check in the
 * auth callback/verify path (see middleware.ts and api routes).
 */
export default function LoginPage() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const shownError = error ?? (urlError && ERROR_MESSAGES[urlError]) ?? null;

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isUpmEmail(email)) {
      setError(ERROR_MESSAGES.invalid_domain);
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        // Should match /auth/callback (used if the user clicks the magic link
        // in the email instead of typing the code).
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    setStep("otp");
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: otp.trim(),
      type: "email",
    });

    if (error) {
      setError(
        error.message.includes("expired")
          ? ERROR_MESSAGES.otp_expired
          : "Invalid code. Please check the email and try again.",
      );
      setLoading(false);
      return;
    }

    // Success — middleware redirects to /signup/complete if the profile isn't
    // finished yet, otherwise on to the page they came from (or home).
    const next = searchParams.get("next") ?? "/";
    window.location.assign(next);
  }

  return (
    <div style={{ maxWidth: 420, margin: "4rem auto", textAlign: "center" }}>
      <h1>Sign in to PassIt</h1>
      <p style={{ color: "var(--muted)" }}>
        Only UPM accounts (@upm.edu.my) can sign in. No password — we email you a code.
      </p>

      {step === "email" ? (
        <form onSubmit={handleRequestOtp}>
          <label className="field">
            <span>UPM email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@upm.edu.my"
              required
              autoFocus
            />
          </label>
          <button className="button" type="submit" disabled={loading} style={{ width: "100%" }}>
            {loading ? "Sending code…" : "Email me a sign-in code"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp}>
          <p style={{ color: "var(--muted)" }}>
            We emailed a 6-digit code to <strong>{email}</strong>. It expires in a few minutes.
          </p>
          <label className="field">
            <span>Sign-in code</span>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 8))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              required
              autoFocus
              style={{ textAlign: "center", fontSize: "1.4rem", letterSpacing: "0.3em" }}
            />
          </label>
          <button className="button" type="submit" disabled={loading || otp.length < 6} style={{ width: "100%" }}>
            {loading ? "Signing in…" : "Verify and sign in"}
          </button>
          <p style={{ marginTop: "1rem" }}>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setStep("email");
                setOtp("");
              }}
            >
              Use a different email
            </button>
          </p>
        </form>
      )}

      {shownError && <p className="error-text" style={{ marginTop: "1rem" }}>{shownError}</p>}
    </div>
  );
}

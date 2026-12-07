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
export default function LoginForm() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const shownError = error ?? (urlError && ERROR_MESSAGES[urlError]) ?? null;

  // Judge demo: one click, no OTP. The API route creates/resets the demo
  // account, signs it in, and middleware routes to the prefilled signup form.
  async function handleDemoLogin() {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/demo-login", { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Demo sign-in failed. Please try again.");
        setDemoLoading(false);
        return;
      }
      window.location.assign("/signup/complete");
    } catch {
      setError("Demo sign-in failed. Please try again.");
      setDemoLoading(false);
    }
  }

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
    // Confirmation copy shown at the bottom of the code step
    setSentNotice("Check your email for the sign-in code.");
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

    // Success — always go through college selection first; the browse feed
    // (or any deep-link) comes after the user confirms their colleges.
    window.location.assign("/colleges");
  }

  return (
    <div style={{ maxWidth: 420, margin: "4rem auto", textAlign: "center" }}>
      <h1>Sign in to PassIt</h1>
      <p style={{ color: "var(--muted)" }}>Only UPM accounts (@upm.edu.my).</p>

      {step === "email" ? (
        <form onSubmit={handleRequestOtp}>
          <label className="field">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@upm.edu.my"
              required
              autoFocus
            />
          </label>
          <button
            className="button"
            type="submit"
            disabled={loading}
            style={{ width: "100%" }}
          >
            {loading ? "Sending code…" : "Email me a sign-in code"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp}>
          <p style={{ color: "var(--muted)" }}>
            We emailed a 6-digit code to <strong>{email}</strong>. It expires in
            a few minutes.
          </p>
          <label className="field">
            <span>Sign-in code</span>
            <input
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 8))
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              required
              autoFocus
              style={{
                textAlign: "center",
                fontSize: "1.4rem",
                letterSpacing: "0.3em",
              }}
            />
          </label>
          <button
            className="button"
            type="submit"
            disabled={loading || otp.length < 6}
            style={{ width: "100%" }}
          >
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

      {shownError && (
        <p className="error-text" style={{ marginTop: "1rem" }}>
          {shownError}
        </p>
      )}

      {step === "otp" && sentNotice && !shownError && (
        <p
          style={{
            color: "var(--muted)",
            marginTop: "1.25rem",
            fontSize: "0.9rem",
          }}
        >
          {sentNotice}
        </p>
      )}

      <div
        style={{
          marginTop: "2.5rem",
          borderTop: "1px solid var(--border, #e5e5e5)",
          paddingTop: "1.5rem",
        }}
      >
        <p
          style={{
            color: "var(--muted)",
            fontSize: "0.875rem",
            marginBottom: "0.75rem",
          }}
        >
          Just looking around?
        </p>
        <button
          type="button"
          className="button secondary"
          onClick={handleDemoLogin}
          disabled={demoLoading || loading}
          style={{ width: "100%" }}
        >
          {demoLoading ? "Starting demo…" : "Try the demo account"}
        </button>
      </div>
    </div>
  );
}

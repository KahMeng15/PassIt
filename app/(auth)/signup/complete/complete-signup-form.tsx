"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Combobox from "@/components/combobox";
import { STUDENT_YEARS, UPM_FACULTIES } from "@/lib/constants";

type Props = {
  email: string;
  avatarUrl: string | null;
  /** Prefill values for the demo account; undefined for real signups. */
  prefill?: {
    full_name: string;
    phone: string;
    student_year: string;
    faculty: string;
  };
};

/**
 * Signup completion form — step 1 of 2 (personal info). Email is verified
 * via OTP and read-only; year and faculty use the category-listing Combobox.
 * College and block selection moved to step 2 (/signup/complete/college).
 * Step-1 values are saved to the profile via /api/profile/step1 so step 2
 * reads them back server-side (no sessionStorage hand-off).
 * Demo judges arrive with the fields prefilled (still editable).
 */
export function CompleteSignupForm({ email, avatarUrl, prefill }: Props) {
  const router = useRouter();
  const [fullName, setFullName] = useState(prefill?.full_name ?? "");
  const [phone, setPhone] = useState(prefill?.phone ?? "");
  const [studentYear, setStudentYear] = useState(prefill?.student_year ?? "");
  const [faculty, setFaculty] = useState(prefill?.faculty ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) return setError("Please enter your full name.");
    if (!studentYear)
      return setError("Please select your current student year.");
    if (!faculty) return setError("Please select your faculty.");

    // Save step-1 data to the profile (still marked incomplete) so the
    // college/block page reads it back from the server — no sessionStorage.
    setSaving(true);
    const res = await fetch("/api/profile/step1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: fullName.trim(),
        phone: phone.trim(),
        student_year: studentYear,
        faculty,
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "Could not save your details. Please try again.");
      setSaving(false);
      return;
    }

    router.push("/signup/complete/college");
  }

  return (
    <div style={{ maxWidth: 480, margin: "2rem auto" }}>
      <h1>Complete your signup</h1>
      <p style={{ color: "var(--muted)" }}>Step 1 of 2</p>

      {avatarUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt="Profile photo"
          width={64}
          height={64}
          style={{ borderRadius: "50%", marginBottom: "1rem" }}
        />
      )}

      <form onSubmit={handleSubmit}>
        <label className="field">
          <span>Full name</span>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>UPM email (verified via sign-in code)</span>
          <input value={email} readOnly disabled />
        </label>

        <label className="field">
          <span>Mobile number (optional)</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 0123456789"
          />
        </label>

        <label className="field">
          <span>Current student year</span>
          <Combobox
            value={studentYear}
            options={STUDENT_YEARS}
            onChange={setStudentYear}
            placeholder="Select year"
            ariaLabel="Current student year"
          />
        </label>

        <label className="field">
          <span>Faculty</span>
          <Combobox
            value={faculty}
            options={UPM_FACULTIES}
            onChange={setFaculty}
            placeholder="Select faculty"
            ariaLabel="Faculty"
          />
        </label>

        {error && <p className="error-text">{error}</p>}

        <button className="button" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Continue"}
        </button>
      </form>
    </div>
  );
}

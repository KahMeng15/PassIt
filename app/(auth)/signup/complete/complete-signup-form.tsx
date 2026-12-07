"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  STUDENT_YEARS,
  UPM_FACULTIES,
  UPM_COLLEGES,
  COLLEGE_BLOCKS,
  OFF_CAMPUS,
} from "@/lib/constants";

type Props = {
  email: string;
  avatarUrl: string | null;
  /** Prefill values for the demo account; undefined for real signups. */
  prefill?: {
    full_name: string;
    phone: string;
    student_year: string;
    faculty: string;
    college: string;
    block: string;
  };
};

const NO_BLOCK = "—"; // placeholder shown when off-campus is selected

/**
 * Signup completion form (Jana). Email is verified via OTP and read-only;
 * the user types their full name. Phone is optional; the college block
 * depends on the chosen college. Demo judges arrive with the fields
 * prefilled (still editable).
 */
export function CompleteSignupForm({ email, avatarUrl, prefill }: Props) {
  const router = useRouter();
  const [fullName, setFullName] = useState(prefill?.full_name ?? "");
  const [phone, setPhone] = useState(prefill?.phone ?? "");
  const [studentYear, setStudentYear] = useState(prefill?.student_year ?? "");
  const [faculty, setFaculty] = useState(prefill?.faculty ?? "");
  const [college, setCollege] = useState(prefill?.college ?? "");
  const [block, setBlock] = useState(prefill?.block ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const blocks = useMemo(() => (college ? COLLEGE_BLOCKS[college] ?? [] : []), [college]);

  function handleCollegeChange(value: string) {
    setCollege(value);
    setBlock(""); // reset block when the college changes
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) return setError("Please enter your full name.");
    if (!studentYear) return setError("Please select your current student year.");
    if (!faculty) return setError("Please select your faculty.");
    if (!college) return setError("Please select your college.");

    setSaving(true);
    const res = await fetch("/api/profile/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        student_year: studentYear,
        faculty,
        college,
        block: college === OFF_CAMPUS ? null : block || null,
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "Could not save your profile. Please try again.");
      setSaving(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <div style={{ maxWidth: 480, margin: "2rem auto" }}>
      <h1>Complete your signup</h1>
      <p style={{ color: "var(--muted)" }}>
        One last step before you can browse and list items on PassIt.
      </p>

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
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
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
          <select value={studentYear} onChange={(e) => setStudentYear(e.target.value)} required>
            <option value="" disabled>
              Select year
            </option>
            {STUDENT_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Faculty</span>
          <select value={faculty} onChange={(e) => setFaculty(e.target.value)} required>
            <option value="" disabled>
              Select faculty
            </option>
            {UPM_FACULTIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>College</span>
          <select value={college} onChange={(e) => handleCollegeChange(e.target.value)} required>
            <option value="" disabled>
              Select college
            </option>
            {UPM_COLLEGES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Block {college === OFF_CAMPUS ? "(not applicable)" : ""}</span>
          <select
            value={block}
            onChange={(e) => setBlock(e.target.value)}
            disabled={!college || college === OFF_CAMPUS}
            required={!!college && college !== OFF_CAMPUS}
          >
            <option value="" disabled>
              {college === OFF_CAMPUS ? NO_BLOCK : college ? "Select block" : "Select a college first"}
            </option>
            {blocks.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>

        {error && <p className="error-text">{error}</p>}

        <button className="button" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Finish signup"}
        </button>
      </form>
    </div>
  );
}

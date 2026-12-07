"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { COLLEGE_BLOCKS, OFF_CAMPUS } from "@/lib/constants";
import { COLLEGE_META, WIDE_LOGOS } from "@/lib/colleges";
import { SIGNUP_STEP1_KEY } from "../complete-signup-form";
import { SIGNUP_NEXT_KEY, safeNextPath } from "@/lib/auth-redirect";

type Props = {
  /** Ids that have a logo file in public/colleges/. */
  availableLogos: string[];
  /** Demo judges arrive preselected on their college + block. */
  prefill?: { college: string; block: string };
};

function CollegeLogo({
  id,
  abbr,
  hasLogo,
  selected,
}: {
  id: string;
  abbr: string;
  hasLogo: boolean;
  selected: boolean;
}) {
  return (
    <span className={`college-circle${selected ? " selected" : ""}`}>
      {hasLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/colleges/${id}.webp`}
          alt=""
          className={WIDE_LOGOS.includes(id) ? "contain" : ""}
        />
      ) : (
        <span className="college-abbr">{abbr}</span>
      )}
    </span>
  );
}

/**
 * Signup step 2: pick exactly one college (reusing the /colleges circle
 * UI), then its blocks appear below as a click-to-select list. Completing
 * registration saves everything from step 1 (carried in sessionStorage)
 * plus the college and block.
 */
export function CollegeBlockPicker({ availableLogos, prefill }: Props) {
  const router = useRouter();
  const [college, setCollege] = useState(prefill?.college ?? "");
  const [block, setBlock] = useState(prefill?.block ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const blocks = useMemo(
    () => (college ? (COLLEGE_BLOCKS[college] ?? []) : []),
    [college],
  );
  const offCampus = college === OFF_CAMPUS;

  function pickCollege(fullName: string) {
    setCollege(fullName);
    setBlock(""); // reset block when the college changes
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!college) return setError("Please select your college.");
    if (!offCampus && !block) return setError("Please select your block.");

    let step1: {
      full_name?: string;
      phone?: string;
      student_year?: string;
      faculty?: string;
    } = {};
    try {
      step1 = JSON.parse(sessionStorage.getItem(SIGNUP_STEP1_KEY) ?? "{}");
    } catch {
      step1 = {};
    }

    if (!step1.full_name || !step1.student_year || !step1.faculty) {
      setError(
        "We lost your step-1 details. Please go back and continue from the personal info page.",
      );
      return;
    }

    setSaving(true);
    const res = await fetch("/api/profile/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: step1.full_name,
        phone: step1.phone || null,
        student_year: step1.student_year,
        faculty: step1.faculty,
        college,
        block: offCampus ? null : block,
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "Could not save your profile. Please try again.");
      setSaving(false);
      return;
    }

    try {
      sessionStorage.removeItem(SIGNUP_STEP1_KEY);
    } catch {
      // ignore — cleanup only
    }

    // Send the user back where they came from (e.g. the listing they tried
    // to contact while signed out); default is the browse feed.
    let next: string | null = null;
    try {
      next = safeNextPath(sessionStorage.getItem(SIGNUP_NEXT_KEY));
      sessionStorage.removeItem(SIGNUP_NEXT_KEY);
    } catch {
      // ignore — no stored destination
    }
    router.push(next ?? "/");
    router.refresh();
  }

  return (
    <div style={{ maxWidth: 480, margin: "2rem auto" }}>
      <h1>Choose your College</h1>
      <p style={{ color: "var(--muted)" }}>Step 2 of 2</p>

      <form onSubmit={handleSubmit}>
        <div
          className={`colleges-grid colleges-grid-picking${college ? " has-selection" : ""}`}
          style={{ marginBottom: "2rem" }}
        >
          {COLLEGE_META.map((c) => {
            const isSelected = college === c.fullName;
            return (
              <button
                key={c.id}
                type="button"
                className={`college-item${isSelected ? " selected" : ""}`}
                onClick={() => pickCollege(c.fullName)}
                aria-pressed={isSelected}
                title={c.name}
              >
                <CollegeLogo
                  id={c.id}
                  abbr={c.abbr}
                  hasLogo={availableLogos.includes(c.id)}
                  selected={isSelected}
                />
                <span className="college-name">{c.name}</span>
              </button>
            );
          })}

          <button
            type="button"
            className={`college-item${offCampus ? " selected" : ""}`}
            onClick={() => pickCollege(OFF_CAMPUS)}
            aria-pressed={offCampus}
            title={OFF_CAMPUS}
          >
            <span className={`college-circle${offCampus ? " selected" : ""}`}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m3 10 9-7 9 7" />
                <path d="M5 10v10h14V10" />
                <path d="M10 20v-6h4v6" />
              </svg>
            </span>
            <span className="college-name">{OFF_CAMPUS}</span>
          </button>
        </div>

        {college && !offCampus && (
          <label className="field">
            <span>Block</span>
            <div className="block-list">
              {blocks.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`block-option${block === b ? " selected" : ""}`}
                  onClick={() => setBlock(b)}
                  aria-pressed={block === b}
                >
                  {b}
                </button>
              ))}
            </div>
          </label>
        )}

        {error && <p className="error-text">{error}</p>}

        <button
          className="button"
          type="submit"
          disabled={saving || !college || (!offCampus && !block)}
        >
          {saving ? "Saving…" : "Finish signup"}
        </button>
      </form>
    </div>
  );
}

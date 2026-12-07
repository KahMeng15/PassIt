"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { COLLEGE_META, WIDE_LOGOS } from "@/lib/colleges";
import { SIGNUP_NEXT_KEY, safeNextPath } from "@/lib/auth-redirect";

/**
 * College picker — "College Screen" wireframe.
 * Multi-select checklist of UPM's 10 residential colleges; the user picks
 * one or more and confirms, which goes to the browse feed filtered by the
 * selected colleges (?college=kc,ktdi,... — feed filtering comes later).
 */

/**
 * Logo lives at public/colleges/<id>.webp. The server page passes the list
 * of ids that actually have a logo file; the rest show their abbreviation.
 */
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

export default function CollegePicker({
  availableLogos,
}: {
  availableLogos: string[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  }

  function toggleAll() {
    const allSelected = selected.length === COLLEGE_META.length;
    setSelected(allSelected ? [] : COLLEGE_META.map((c) => c.id));
  }

  function confirmSelection() {
    if (selected.length === 0) return;
    // If the user came from a gated deep link (e.g. a listing they tried to
    // contact while signed out), send them back there; default is the feed.
    let next: string | null = null;
    try {
      next = safeNextPath(sessionStorage.getItem(SIGNUP_NEXT_KEY));
      sessionStorage.removeItem(SIGNUP_NEXT_KEY);
    } catch {
      // storage unavailable — default destination
    }
    router.push(next ?? `/?college=${selected.join(",")}`);
  }

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>
      <h1 className="colleges-title">Choose your College</h1>
      <p className="colleges-subtitle">
        You may pick more than 1 college if you want.
      </p>

      <button
        type="button"
        className="button secondary colleges-select-all"
        onClick={toggleAll}
      >
        {selected.length === COLLEGE_META.length
          ? "Deselect all"
          : "Select all"}
      </button>

      <div className="colleges-grid">
        {COLLEGE_META.map((college) => {
          const isSelected = selected.includes(college.id);
          return (
            <button
              key={college.id}
              type="button"
              className={`college-item${isSelected ? " selected" : ""}`}
              onClick={() => toggle(college.id)}
              aria-pressed={isSelected}
              title={college.name}
            >
              <CollegeLogo
                id={college.id}
                abbr={college.abbr}
                hasLogo={availableLogos.includes(college.id)}
                selected={isSelected}
              />
              <span className="college-name">{college.name}</span>
            </button>
          );
        })}
      </div>

      <button
        className="button block"
        style={{ marginTop: "2rem" }}
        onClick={confirmSelection}
        disabled={selected.length === 0}
      >
        Confirm selection
      </button>
    </div>
  );
}

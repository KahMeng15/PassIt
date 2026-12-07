"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * College picker — "College Screen" wireframe.
 * Multi-select checklist of UPM's 10 residential colleges; the user picks
 * one or more and confirms, which goes to the browse feed filtered by the
 * selected colleges (?college=kc,ktdi,... — feed filtering comes later).
 */
const COLLEGES = [
  { id: "kc", name: "Chancellor College", abbr: "KC" },
  { id: "k14", name: "Fourteenth College", abbr: "K14" },
  { id: "kpz", name: "Pendeta Za'ba College", abbr: "KPZ" },
  { id: "ktdi", name: "Tun Dr Ismail College", abbr: "KTDI" },
  { id: "upms", name: "Sri Rajang College (Bintulu)", abbr: "UPMS" },
  { id: "kosass", name: "Sultan Alaeddin Suleiman Shah College", abbr: "KOSASS" },
  { id: "k12", name: "Twelfth College", abbr: "K12" },
  { id: "ktag", name: "Aishah Ghani College", abbr: "KTAG" },
  { id: "k10", name: "Tenth College", abbr: "K10" },
  { id: "kmb", name: "Mustaffa Babjee College", abbr: "KMB" },
];

/**
 * Logo lives at public/colleges/<id>.png. The server page passes the list
 * of ids that actually have a logo file; the rest show their abbreviation.
 * Wide wordmark logos (ktdi) use "contain" so they aren't cropped.
 */
const WIDE_LOGOS = ["ktdi"];

function CollegeLogo({ id, abbr, hasLogo, selected }: { id: string; abbr: string; hasLogo: boolean; selected: boolean }) {
  return (
    <span className={`college-circle${selected ? " selected" : ""}`}>
      {hasLogo ? (
        <img
          src={`/colleges/${id}.png`}
          alt=""
          className={WIDE_LOGOS.includes(id) ? "contain" : ""}
        />
      ) : (
        <span className="college-abbr">{abbr}</span>
      )}
    </span>
  );
}

export default function CollegePicker({ availableLogos }: { availableLogos: string[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  }

  function toggleAll() {
    const allSelected = selected.length === COLLEGES.length;
    setSelected(allSelected ? [] : COLLEGES.map((c) => c.id));
  }

  function confirmSelection() {
    if (selected.length === 0) return;
    router.push(`/?college=${selected.join(",")}`);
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
        {selected.length === COLLEGES.length ? "Deselect all" : "Select all"}
      </button>

      <div className="colleges-grid">
        {COLLEGES.map((college) => {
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

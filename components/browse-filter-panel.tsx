"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CATEGORY_OPTIONS,
  CONTACT_METHODS,
  COLLEGE_OPTIONS,
  COLLEGE_SHORT,
} from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";

/**
 * Feed filter panel — Milestone 4 (Sarah). Matches the wireframe "101" screen:
 * the burger button opens a panel with four toggle sections.
 *
 * - My College ON = filter to the signed-in user's college; OFF = all colleges
 *   (mutually exclusive: one scope is always active)
 * - All Categories ON = no category filter; OFF = pick one or more chips
 * - All contact methods ON = no contact filter; OFF = pick one or more chips
 * - All renting methods ON = free + paid both; OFF = pick Free or Paid chips
 * - Reset clears everything; Search applies (plain GET form → URL params the
 *   feed server component already reads, so it works even without JS).
 *   Multi-select params are comma-separated (category=Clothing,Books).
 */
export default function FilterPanel({
  hasCollege,
  current,
}: {
  /** Whether the signed-in user has a college on their profile. */
  hasCollege: boolean;
  current: {
    q: string;
    category: string[];
    contact: ContactMethod[];
    /** Subset of ["free","paid"]; empty = all methods included. */
    rent: string[];
    /** "mine" = my-college scope; "all" = all colleges; "picked" = chips active. */
    college: "mine" | "all" | "picked";
    /** College IDs picked via the panel chips (college=kc,k14,…). */
    pickedColleges?: string[];
  };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // Client-side navigations can transiently pass null arrays (streaming race);
  // default to empty lists so the panel never crashes.
  const safeCategory = current.category ?? [];
  const safeContact = current.contact ?? [];
  const safeRent = current.rent ?? [];

  const [myCollege, setMyCollege] = useState(
    current.college === "mine" && hasCollege,
  );
  const [colleges, setColleges] = useState<string[]>(
    current.college === "picked" ? (current.pickedColleges ?? []) : [],
  );
  const [categoryAll, setCategoryAll] = useState(safeCategory.length === 0);
  const [categories, setCategories] = useState<string[]>(safeCategory);
  const [contactAll, setContactAll] = useState(safeContact.length === 0);
  const [contacts, setContacts] = useState<ContactMethod[]>(safeContact);
  const [rentAll, setRentAll] = useState(safeRent.length === 0);
  const [rentPicks, setRentPicks] = useState<string[]>(safeRent);

  function toggleCategoryAll() {
    const next = !categoryAll;
    setCategoryAll(next);
    if (next)
      setCategories([]); // "all" ON clears specific picks
    else setCategories([CATEGORY_OPTIONS[0]]); // off = reveal chips with a starter pick
  }

  function toggleContactAll() {
    const next = !contactAll;
    setContactAll(next);
    if (next) setContacts([]);
    else setContacts([CONTACT_METHODS[0].value]);
  }

  function toggleRentAll() {
    const next = !rentAll;
    setRentAll(next);
    if (next) setRentPicks([]);
    else setRentPicks(["free"]); // off = reveal chips with a starter pick
  }

  /** Renting method is single-choice: picking one chip replaces the other. */
  function pickRent(value: string) {
    setRentPicks((prev) => (prev.includes(value) ? [] : [value]));
  }

  function toggleChip<T>(list: T[], item: T, setter: (v: T[]) => void) {
    setter(
      list.includes(item) ? list.filter((x) => x !== item) : [...list, item],
    );
  }

  // Reset only applies when something has actually been changed from the
  // initial state; otherwise the button is grayed out.
  const sameList = (a: string[], b: string[]) =>
    a.length === b.length && a.every((x) => b.includes(x));
  const isDefault =
    myCollege === (current.college === "mine" && hasCollege) &&
    sameList(
      colleges,
      current.college === "picked" ? (current.pickedColleges ?? []) : [],
    ) &&
    categoryAll === (safeCategory.length === 0) &&
    sameList(categories, safeCategory) &&
    contactAll === (safeContact.length === 0) &&
    sameList(contacts, safeContact) &&
    rentAll === (safeRent.length === 0) &&
    sameList(rentPicks, safeRent);

  function reset() {
    setMyCollege(false);
    setColleges([]);
    setCategoryAll(true);
    setCategories([]);
    setContactAll(true);
    setContacts([]);
    setRentAll(true);
    setRentPicks([]);
    router.push("/browse");
    setOpen(false);
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (current.q) params.set("q", current.q);
    if (!categoryAll && categories.length)
      params.set("category", categories.join(","));
    if (!contactAll && contacts.length)
      params.set("contact", contacts.join(","));
    if (!rentAll && rentPicks.length) params.set("rent", rentPicks.join(","));
    if (colleges.length) params.set("college", colleges.join(","));
    else if (!myCollege && hasCollege) params.set("college", "all");
    router.push(`/browse${params.toString() ? `?${params}` : ""}`);
    setOpen(false);
  }

  return (
    <div className="filter-panel-root">
      <button
        type="button"
        className={`burger-button${open ? " open" : ""}`}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? "Close filters" : "Open filters"}
        title="Filters"
      >
        <span className="burger-line" />
        <span className="burger-line" />
        <span className="burger-line" />
      </button>

      {open && (
        <div className="filter-panel">
          {hasCollege && (
            <div className="filter-row">
              <div className="filter-label">
                <span className="filter-title">My College</span>
                <span className="filter-sub">
                  {myCollege
                    ? "Only items near you"
                    : colleges.length
                      ? `${colleges.length} picked`
                      : "Showing every college"}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={myCollege}
                className={`toggle-switch${myCollege ? " on" : ""}`}
                onClick={() => {
                  setMyCollege(!myCollege);
                  if (!myCollege) setColleges([]); // back to "mine": clear picks
                }}
              >
                <span className="toggle-knob" />
              </button>
            </div>
          )}
          {hasCollege && !myCollege && (
            <div className="option-chips">
              <button
                type="button"
                className={`option-chip${colleges.length === 0 ? " active" : ""}`}
                onClick={() => setColleges([])}
                title="Show items from every college"
              >
                All
              </button>
              {COLLEGE_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`option-chip${colleges.includes(c.id) ? " active" : ""}`}
                  onClick={() => toggleChip(colleges, c.id, setColleges)}
                  title={c.name}
                >
                  {COLLEGE_SHORT[c.id] ?? c.name}
                </button>
              ))}
            </div>
          )}

          <div className="filter-row">
            <div className="filter-label">
              <span className="filter-title">All Categories</span>
              <span className="filter-sub">
                {categoryAll
                  ? "Every category included"
                  : categories.length
                    ? `${categories.length} selected`
                    : "Pick one or more"}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={categoryAll}
              className={`toggle-switch${categoryAll ? " on" : ""}`}
              onClick={toggleCategoryAll}
            >
              <span className="toggle-knob" />
            </button>
          </div>
          {!categoryAll && (
            <div className="option-chips">
              {CATEGORY_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`option-chip${categories.includes(c) ? " active" : ""}`}
                  onClick={() => toggleChip(categories, c, setCategories)}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <div className="filter-row">
            <div className="filter-label">
              <span className="filter-title">All contact methods</span>
              <span className="filter-sub">
                {contactAll
                  ? "Every method included"
                  : contacts.length
                    ? `${contacts.length} selected`
                    : "Pick one or more"}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={contactAll}
              className={`toggle-switch${contactAll ? " on" : ""}`}
              onClick={toggleContactAll}
            >
              <span className="toggle-knob" />
            </button>
          </div>
          {!contactAll && (
            <div className="option-chips">
              {CONTACT_METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  className={`option-chip${contacts.includes(m.value) ? " active" : ""}`}
                  onClick={() => toggleChip(contacts, m.value, setContacts)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}

          <div className="filter-row">
            <div className="filter-label">
              <span className="filter-title">All renting methods</span>
              <span className="filter-sub">
                {rentAll
                  ? "Free and paid included"
                  : rentPicks.length
                    ? rentPicks[0] === "free"
                      ? "Free only"
                      : "Paid only"
                    : "Pick one"}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={rentAll}
              className={`toggle-switch${rentAll ? " on" : ""}`}
              onClick={toggleRentAll}
            >
              <span className="toggle-knob" />
            </button>
          </div>
          {!rentAll && (
            <div className="option-chips">
              {[
                { value: "free", label: "Free" },
                { value: "paid", label: "Paid" },
              ].map((r) => (
                <button
                  key={r.value}
                  type="button"
                  className={`option-chip${rentPicks.includes(r.value) ? " active" : ""}`}
                  onClick={() => pickRent(r.value)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}

          <div className="filter-actions">
            <button
              type="button"
              className="button secondary"
              onClick={reset}
              disabled={isDefault}
            >
              Reset
            </button>
            <button type="button" className="button" onClick={search}>
              Search
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

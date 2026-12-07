"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Type-to-filter combobox: type to narrow the option list, or open the list
 * and click an option. Styled white to match the pill inputs.
 * Used for the Category field on the listing form.
 */
export default function Combobox({
  value,
  options,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = options.filter((opt) =>
    opt.toLowerCase().includes(typed.trim().toLowerCase()),
  );

  function pick(opt: string) {
    onChange(opt);
    setTyped("");
    setOpen(false);
  }

  return (
    <div className="combobox" ref={wrapRef}>
      <div className="combobox-row">
        <input
          type="text"
          className="combobox-input"
          value={open ? typed : value}
          placeholder={
            open
              ? value || placeholder || "Type to search…"
              : value || placeholder
          }
          aria-label={ariaLabel}
          onFocus={() => {
            setOpen(true);
            setTyped("");
          }}
          onChange={(e) => {
            setTyped(e.target.value);
            setOpen(true);
          }}
        />
        <button
          type="button"
          className="combobox-arrow"
          aria-label="Toggle options"
          onClick={() => {
            setOpen(!open);
            setTyped("");
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              transform: open ? "rotate(180deg)" : "none",
              transition: "transform 0.2s",
            }}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
      {open && (
        <div className="combobox-list">
          {filtered.length ? (
            filtered.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`combobox-option${opt === value ? " selected" : ""}`}
                onClick={() => pick(opt)}
              >
                {opt}
              </button>
            ))
          ) : (
            <div className="combobox-empty">No matches</div>
          )}
        </div>
      )}
    </div>
  );
}

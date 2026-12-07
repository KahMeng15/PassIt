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
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Close when tapping/clicking outside. Use pointerdown so touch taps are
  // detected too (mousedown is not reliably synthesized on mobile).
  useEffect(() => {
    function onDocPointerDown(e: PointerEvent | MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onDocPointerDown);
    document.addEventListener("mousedown", onDocPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onDocPointerDown);
      document.removeEventListener("mousedown", onDocPointerDown);
    };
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
                // iOS sometimes swallows the click on a scrollable list (treats
                // it as a scroll) — handle the touch directly as a fallback.
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  touchStartRef.current = { x: t.clientX, y: t.clientY };
                }}
                onTouchEnd={(e) => {
                  // Ignore swipes: only treat as a pick when the finger
                  // barely moved (a tap, not a scroll gesture).
                  const start = touchStartRef.current;
                  const t = e.changedTouches[0];
                  touchStartRef.current = null;
                  if (
                    start &&
                    t &&
                    Math.abs(t.clientX - start.x) < 10 &&
                    Math.abs(t.clientY - start.y) < 10
                  ) {
                    e.preventDefault();
                    pick(opt);
                  }
                }}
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

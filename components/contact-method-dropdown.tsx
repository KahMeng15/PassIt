"use client";

import { useEffect, useRef, useState } from "react";
import { CONTACT_METHODS } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";

/**
 * Click-only dropdown for Contact method (fixed values the backend validates).
 * Styled white to match the pill inputs; opens a white option card.
 */
export default function ContactMethodDropdown({
  value,
  onChange,
  ariaLabel,
}: {
  value: ContactMethod;
  onChange: (value: ContactMethod) => void;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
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

  const currentLabel =
    CONTACT_METHODS.find((m) => m.value === value)?.label ?? value;

  return (
    <div className="combobox" ref={wrapRef}>
      <div className="combobox-row">
        <button
          type="button"
          className="combobox-input"
          aria-label={ariaLabel}
          onClick={() => setOpen(!open)}
        >
          {currentLabel}
        </button>
        <button
          type="button"
          className="combobox-arrow"
          aria-label="Toggle options"
          onClick={() => setOpen(!open)}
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
          {CONTACT_METHODS.map((m) => (
            <button
              key={m.value}
              type="button"
              className={`combobox-option${m.value === value ? " selected" : ""}`}
              onClick={() => {
                onChange(m.value);
                setOpen(false);
              }}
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
                  onChange(m.value);
                  setOpen(false);
                }
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

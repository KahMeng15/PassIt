"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Themed date picker: a styled field that opens our own calendar popup
 * (month grid, prev/next month, today highlight, past dates disabled)
 * instead of the browser's native picker. Value is a yyyy-mm-dd string.
 * The popup renders through a portal so cards' stacking contexts can't
 * cover it (same approach as the delete dialog).
 */
export default function ThemedDatePicker({
  value,
  onChange,
  min,
  ariaLabel = "Pick a date",
  disabled = false,
}: {
  value: string;
  onChange: (date: string) => void;
  /** Minimum selectable date (yyyy-mm-dd). Earlier days are disabled. */
  min?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  // Popup coordinates (fixed positioning), computed on open so the calendar
  // sits right below the field — or above it when there's no room underneath.
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-11

  function toggleOpen() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = fieldRef.current?.getBoundingClientRect();
    if (rect) {
      const POPUP_H = 400; // approx popup height
      const POPUP_W = 280;
      const GAP = 6;
      const spaceBelow = window.innerHeight - rect.bottom;

      // The calendar ALWAYS opens below the field. If there isn't room on
      // screen, scroll the page just enough to make room (only when the
      // remaining page below can supply it); otherwise open below anyway —
      // it may extend past the fold, which is fine.
      let scrollAdjust = 0;
      if (spaceBelow < POPUP_H) {
        const roomInPageBelow = Math.max(
          0,
          document.documentElement.scrollHeight - window.scrollY - rect.bottom,
        );
        scrollAdjust = Math.min(POPUP_H - spaceBelow, roomInPageBelow);
        if (scrollAdjust > 0) {
          window.scrollBy({ top: scrollAdjust, behavior: "instant" });
          // Re-measure after the scroll; re-baseline the scroll-close tracker
          scrollAdjustRef.current = scrollAdjust;
        }
      }

      const rect2 = fieldRef.current?.getBoundingClientRect();
      const r = rect2 ?? rect;
      const top = window.scrollY + r.bottom + GAP;
      const left = Math.min(
        Math.max(8, r.left),
        window.innerWidth - POPUP_W - 8,
      );
      setPos({ top, left });
    }
    setOpen(true);
  }

  // Close when the user scrolls meaningfully beyond the auto-scroll we made
  // when opening — tiny scrolls (trackpad drift) don't kill the popup.
  const scrollAdjustRef = useRef(0);
  useEffect(() => {
    if (!open) return;
    let start = window.scrollY;
    function onScroll() {
      if (Math.abs(window.scrollY - start) > 24) {
        setOpen(false);
      } else {
        start = window.scrollY; // small drift, don't accumulate
      }
    }
    // Baseline AFTER our own auto-scroll, so it doesn't count as a user scroll
    const t = setTimeout(() => {
      start = window.scrollY;
      window.addEventListener("scroll", onScroll, { passive: true });
    }, 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
      scrollAdjustRef.current = 0;
    };
  }, [open]);

  // (Outside clicks are handled by the backdrop rendered with the popup.)

  const minDate = min ? new Date(`${min}T00:00:00`) : null;
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const todayStr = fmt(today);
  const selected = value || null;

  // Grid: first day-of-week offset (Mon-first) + all days of the viewed month
  const first = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const leadingBlanks = (first.getDay() + 6) % 7; // Monday-first

  function pick(dateStr: string) {
    onChange(dateStr);
    setOpen(false);
  }

  function stepMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  const monthLabel = first.toLocaleDateString("en-MY", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="date-picker-root" ref={wrapRef}>
      <button
        ref={fieldRef}
        type="button"
        className={`date-picker-field${open ? " open" : ""}`}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={toggleOpen}
      >
        <span className={value ? "" : "date-placeholder"}>
          {value
            ? new Date(`${value}T00:00:00`).toLocaleDateString("en-MY", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "Pick a date"}
        </span>
        {/* Calendar glyph */}
        <svg
          className="date-picker-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>

      {open &&
        pos &&
        createPortal(
          <>
            {/* Backdrop: separates the calendar from page content underneath
                and gives a deliberate click-away target */}
            <div
              className="date-popup-backdrop"
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <div
              ref={popupRef}
              className="date-popup"
              role="dialog"
              aria-label="Calendar"
              style={{ top: pos.top, left: pos.left }}
            >
              <div className="date-popup-head">
                <span className="date-popup-month">{monthLabel}</span>
                <div className="date-popup-nav">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => stepMonth(-1)}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => stepMonth(1)}
                  >
                    ›
                  </button>
                </div>
              </div>
              <div className="date-popup-grid">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                  <span key={`wd-${i}`} className="date-popup-weekday">
                    {d}
                  </span>
                ))}
                {Array.from({ length: leadingBlanks }).map((_, i) => (
                  <span key={`blank-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1;
                  const dateObj = new Date(viewYear, viewMonth, day);
                  const dateStr = fmt(dateObj);
                  const isPast = minDate ? dateObj < minDate : false;
                  const isSelected = dateStr === selected;
                  const isToday = dateStr === todayStr;
                  return (
                    <button
                      key={dateStr}
                      type="button"
                      disabled={isPast}
                      className={`date-popup-day${isSelected ? " selected" : ""}${isToday && !isSelected ? " today" : ""}`}
                      onClick={() => pick(dateStr)}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          </>,
          document.body,
        )}
    </div>
  );
}

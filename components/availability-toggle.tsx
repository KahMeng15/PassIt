"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { confirmAvailability } from "@/app/actions/availability";
import ThemedDatePicker from "@/components/themed-date-picker";

/**
 * Availability switch for My Listings cards — wireframe "007".
 * Small switch that sits in the title row: a tiny colored status dot
 * (green/gray) hints the state, the switch itself is black=on / gray=off,
 * and a tooltip explains it. When turned OFF, the label "Unavailable until …"
 * appears and a date-choice box opens; saving a date marks the item
 * temporarily unavailable via the existing confirmAvailability server
 * action, so the reminder system keeps working.
 */
export default function AvailabilityToggle({
  listingId,
  initialAvailable,
  initialStatus,
  unavailableUntil,
}: {
  listingId: string;
  initialAvailable: boolean;
  initialStatus:
    "available" | "unavailable_temp" | "unavailable_perm" | "stale";
  unavailableUntil: string | null;
}) {
  const router = useRouter();
  const [available, setAvailable] = useState(initialAvailable);
  const [status, setStatus] = useState(initialStatus);
  const [untilDate, setUntilDate] = useState(unavailableUntil ?? "");
  const [busy, setBusy] = useState(false);
  // The date-choice box only shows while the owner is actively choosing;
  // once they hit Set (or the state is already saved), it stays hidden.
  const [showDateBox, setShowDateBox] = useState(false);

  async function setAvailableResult(result: "available" | "temp" | "perm") {
    setBusy(true);
    const { error } = await confirmAvailability(
      listingId,
      result,
      untilDate || undefined,
    );
    setBusy(false);
    if (error) {
      // Server failed: revert the optimistic flip so UI matches the DB.
      setAvailable(initialAvailable);
      setStatus(initialStatus);
      return;
    }
    setAvailable(result === "available");
    if (result === "temp") setStatus("unavailable_temp");
    if (result === "perm") setStatus("unavailable_perm");
    if (result === "available") setStatus("available");
    setShowDateBox(false); // box disappears once the choice is saved
    router.refresh();
  }

  function handleToggle() {
    if (available) {
      // Turning OFF: animate instantly (optimistic) and reveal the date
      // picker; the temp-unavailable save only happens when they pick a
      // date and hit Set.
      setAvailable(false);
      setShowDateBox(true);
    } else {
      // Turning ON: flip immediately so it feels instant; the server
      // call runs in the background and reverts the flip only on error.
      setShowDateBox(false);
      setAvailable(true);
      setAvailableResult("available");
    }
  }

  // The OFF label is no longer rendered under the switch; the state is
  // visible from the dot + switch themselves and the date box when open.
  return (
    <>
      {/* Title-row part: dot + switch only. Stays put on the right edge
          whether the switch is on or off. */}
      <div className="availability-toggle">
        <span className={`status-dot${available ? " on" : ""}`} aria-hidden />
        <button
          type="button"
          role="switch"
          aria-checked={available}
          disabled={busy}
          className={`toggle-switch${available ? " on" : ""}`}
          onClick={handleToggle}
          title={available ? "Mark as unavailable" : "Mark as available"}
        >
          <span className="toggle-knob" />
        </button>
      </div>

      {/* Date box is a full-width flex item in the title row, so it wraps
          to its own line below without squeezing the item name. */}
      {!available && showDateBox && (
        <div className="unavailable-choice">
          <div className="unavailable-option">
            <span className="unavailable-option-label">Unavailable until:</span>
            <ThemedDatePicker
              value={untilDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(d) => setUntilDate(d)}
              ariaLabel="Available again from"
            />
            <button
              type="button"
              className="option-chip"
              disabled={busy || !untilDate}
              onClick={() => setAvailableResult("temp")}
            >
              Set
            </button>
          </div>
        </div>
      )}

      {/* After Set is saved: show the saved "Unavailable until" date on its
          own line, left-aligned under the item name. */}
      {!available &&
        !showDateBox &&
        status === "unavailable_temp" &&
        untilDate && (
          <span className="availability-label off">
            Unavailable until: {untilDate}
          </span>
        )}
    </>
  );
}

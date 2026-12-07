"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { confirmAvailability } from "@/app/actions/availability";

/**
 * Availability nudge buttons: "Is this still available?"
 * Yes keeps it live, Temp hides it until a date, Perm retires it.
 */
export default function AvailabilityNudge({
  listingId,
}: {
  listingId: string;
}) {
  const router = useRouter();
  const [showDate, setShowDate] = useState(false);
  const [untilDate, setUntilDate] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(result: "available" | "temp" | "perm") {
    setBusy(true);
    const { error } = await confirmAvailability(
      listingId,
      result,
      untilDate || undefined,
    );
    setBusy(false);
    if (error) {
      alert(error);
      return;
    }
    setShowDate(false);
    router.refresh();
  }

  return (
    <div style={{ display: "grid", gap: "0.5rem", marginTop: "0.75rem" }}>
      <p style={{ margin: 0 }}>Is this still available?</p>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <button
          className="button"
          disabled={busy}
          onClick={() => submit("available")}
        >
          Yes
        </button>
        <button
          className="button secondary"
          disabled={busy}
          onClick={() => setShowDate((v) => !v)}
        >
          Temporarily unavailable
        </button>
        <button
          className="button secondary"
          disabled={busy}
          onClick={() => submit("perm")}
        >
          Permanently unavailable
        </button>
      </div>
      {showDate && (
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <input
            type="date"
            value={untilDate}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setUntilDate(e.target.value)}
          />
          <button
            className="button"
            disabled={busy || !untilDate}
            onClick={() => submit("temp")}
          >
            Save
          </button>
        </div>
      )}
    </div>
  );
}

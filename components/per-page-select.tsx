"use client";

/**
 * Per-page size selector for the browse feed. Live inside the search
 * <form>, so submitting it reloads the feed with ?per=… (the form's
 * hidden inputs carry the active filters). Submits automatically on
 * change so the user doesn't need a second "Apply" click.
 */
export default function PerPageSelect({
  options,
  current,
}: {
  options: number[];
  current: number;
}) {
  return (
    <select
      id="per"
      name="per"
      defaultValue={String(current)}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      {options.map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
    </select>
  );
}

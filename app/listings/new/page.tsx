"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CONTACT_METHODS } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";

const MAX_IMAGES = 5;
const BUCKET = "listing-images";

/** Methods that work with a plain mobile number (vs. needing a handle). */
const PHONE_METHODS: ContactMethod[] = ["whatsapp", "sms"];

/**
 * Create-listing form — Milestone 3 (Sarah frontend / Qaiyyum backend).
 * Handles: title, description, price note, contact method + value,
 * and up to 5 image uploads into storage under `listing-images/<user-id>/`.
 * TODO: image previews, remove-image before upload, drag-to-reorder, validation.
 */
export default function NewListingPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priceNote, setPriceNote] = useState("");
  const [contactMethod, setContactMethod] = useState<ContactMethod>("whatsapp");
  const [contactValue, setContactValue] = useState("");
  const [useMyNumber, setUseMyNumber] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    if (useMyNumber && !PHONE_METHODS.includes(contactMethod)) {
      setError("Your mobile number can only be used for WhatsApp or SMS contact.");
      setSaving(false);
      return;
    }

    let listingId: string | null = null;

    if (useMyNumber) {
      // Phone stays private (the schema blocks client reads via a column-level
      // grant): send only the flag and let the server resolve profiles.phone
      // into contact_value.
      const res = await fetch("/api/listings/create-with-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, price_note: priceNote || null, contact_method: contactMethod }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Could not create listing");
        setSaving(false);
        return;
      }
      listingId = (await res.json()).id;
    } else {
      if (!contactValue.trim()) {
        setError("Please enter your contact handle, or tick \"use my mobile number\".");
        setSaving(false);
        return;
      }

      const { data: listing, error: insertError } = await supabase
        .from("listings")
        .insert({
          owner_id: user.id,
          title,
          description,
          price_note: priceNote || null,
          contact_method: contactMethod,
          contact_value: contactValue.trim(),
        })
        .select("id")
        .single();

      if (insertError || !listing) {
        setError(insertError?.message ?? "Could not create listing");
        setSaving(false);
        return;
      }
      listingId = listing.id;
    }

    // Upload images one by one (RLS restricts uploads to your own folder)
    for (let i = 0; i < Math.min(files.length, MAX_IMAGES); i++) {
      const file = files[i];
      const path = `${user.id}/${listingId}/${i}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file);

      if (uploadError) {
        setError(`Image upload failed: ${uploadError.message}`);
        setSaving(false);
        return;
      }

      await supabase.from("listing_images").insert({
        listing_id: listingId,
        storage_path: path,
        sort_order: i,
      });
    }

    router.push(`/listings/${listingId}`);
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 560, margin: "0 auto" }}>
      <h1>List an item</h1>

      <label className="field">
        <span>Title *</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
          placeholder="e.g. Corporate shirt (male, size L)"
        />
      </label>

      <label className="field">
        <span>Description</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          placeholder="Condition, size, what it's good for…"
        />
      </label>

      <label className="field">
        <span>Price note (optional)</span>
        <input
          value={priceNote}
          onChange={(e) => setPriceNote(e.target.value)}
          placeholder="e.g. Free, RM5/day, negotiable"
        />
      </label>

      <label className="field">
        <span>Contact method *</span>
        <select
          value={contactMethod}
          onChange={(e) => setContactMethod(e.target.value as ContactMethod)}
        >
          {CONTACT_METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </label>

      {PHONE_METHODS.includes(contactMethod) && (
        <label className="field" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <input
            type="checkbox"
            checked={useMyNumber}
            onChange={(e) => setUseMyNumber(e.target.checked)}
          />
          <span style={{ marginBottom: 0 }}>Use my mobile number</span>
        </label>
      )}

      {useMyNumber ? (
        <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
          Borrowers will see a WhatsApp/SMS button — your number is never shown publicly.
        </p>
      ) : (
        <label className="field">
          <span>Contact value * (@handle or email — hidden from the public)</span>
          <input
            value={contactValue}
            onChange={(e) => setContactValue(e.target.value)}
            required
            placeholder={
              contactMethod === "email"
                ? "you@upm.edu.my"
                : contactMethod === "telegram"
                  ? "@yourhandle"
                  : "60123456789"
            }
          />
        </label>
      )}

      <label className="field">
        <span>Images (up to {MAX_IMAGES})</span>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, MAX_IMAGES))}
        />
      </label>

      {error && <p className="error-text">{error}</p>}

      <button className="button" type="submit" disabled={saving}>
        {saving ? "Publishing…" : "Publish listing"}
      </button>
    </form>
  );
}

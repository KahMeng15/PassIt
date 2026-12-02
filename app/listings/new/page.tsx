"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CONTACT_METHODS } from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";

const MAX_IMAGES = 5;
const BUCKET = "listing-images";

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

    const { data: listing, error: insertError } = await supabase
      .from("listings")
      .insert({
        owner_id: user.id,
        title,
        description,
        price_note: priceNote || null,
        contact_method: contactMethod,
        contact_value: contactValue,
      })
      .select("id")
      .single();

    if (insertError || !listing) {
      setError(insertError?.message ?? "Could not create listing");
      setSaving(false);
      return;
    }

    // Upload images one by one (RLS restricts uploads to your own folder)
    for (let i = 0; i < Math.min(files.length, MAX_IMAGES); i++) {
      const file = files[i];
      const path = `${user.id}/${listing.id}/${i}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file);

      if (uploadError) {
        setError(`Image upload failed: ${uploadError.message}`);
        setSaving(false);
        return;
      }

      await supabase.from("listing_images").insert({
        listing_id: listing.id,
        storage_path: path,
        sort_order: i,
      });
    }

    router.push(`/listings/${listing.id}`);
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

      <label className="field">
        <span>Contact value * (phone number, @handle, or email)</span>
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

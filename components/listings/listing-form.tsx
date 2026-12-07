"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  CATEGORY_OPTIONS,
  CONTACT_METHODS,
  isPhoneNumber,
  normalizePhone,
} from "@/lib/constants";
import type { ContactMethod } from "@/types/database.types";
import Combobox from "@/components/combobox";
import BackButton from "@/components/back-button";
import ContactMethodDropdown from "@/components/contact-method-dropdown";
import { compressImage } from "@/lib/image-compression";

const MAX_IMAGES = 5;
const BUCKET = "listing-images";

/** Methods that work with a plain mobile number (vs. needing a handle). */
const PHONE_METHODS: ContactMethod[] = ["whatsapp", "sms"];

/** Fields editable by the owner, in the shape the DB expects. */
export type EditableListing = {
  id?: string;
  title: string;
  description: string;
  category: string | null;
  price_note: string | null;
  contact_method: ContactMethod;
  contact_value: string;
};

/** Existing images on the listing (edit mode only). */
export type ExistingImage = {
  id: string;
  storage_path: string;
  sort_order: number;
};

/**
 * Shared listing form — Milestone 3 (Sarah).
 * Used by both the create page (app/listings/new) and the edit page
 * (app/listings/[id]/edit). Handles: title, description, category, price
 * note, contact method + value (or "use my mobile number", resolved
 * server-side on create so the phone is never in the browser's request to
 * PostgREST), and up to 5 image uploads into storage under
 * `listing-images/<user-id>/`.
 *
 * Edit mode (pass `initial`): updates the row in place, lets the owner
 * remove existing images and add new ones. "Use my mobile number" is
 * create-only — on edit the resolved contact value is unknown client-side
 * (the column grant blocks reading it), so it is left untouched unless the
 * owner picks a different method/value.
 */
export default function ListingForm({
  initial,
  existingImages = [],
  fromMyListings = false,
}: {
  /** Present = edit mode; absent = create mode. */
  initial?: EditableListing;
  existingImages?: ExistingImage[];
  /** Edit page passes the ?from marker through so the post-save redirect
      lands on the detail page with the same marker (back → that origin). */
  fromMyListings?: string | boolean;
}) {
  const isEdit = Boolean(initial?.id);
  const router = useRouter();
  // ?from=my-listings is carried through to the detail redirect so the
  // back arrow there returns to My Listings (see detail page's from marker).
  const searchParams = useSearchParams();
  const fromMarker = (() => {
    const marker =
      typeof fromMyListings === "string"
        ? fromMyListings
        : fromMyListings
          ? "my-listings"
          : searchParams.get("from");
    return marker ? `?from=${marker}` : "";
  })();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [category, setCategory] = useState(initial?.category ?? "Clothing");
  // Rental type: "paid" = price input shown, saves "RM <n>"; "free" = no price
  const [rentalType, setRentalType] = useState<"paid" | "free">(
    initial?.price_note?.trim().toLowerCase() === "free" ? "free" : "paid",
  );
  // Price input stays mounted briefly while collapsing so its exit animation plays
  const [priceVisible, setPriceVisible] = useState(rentalType === "paid");
  const [priceCollapsing, setPriceCollapsing] = useState(false);
  const [priceNote, setPriceNote] = useState(
    initial?.price_note && initial.price_note.trim().toLowerCase() !== "free"
      ? initial.price_note
          .replace(/^rm\s*/i, "")
          .replace(/\/\s*(day|week|month|hour)\s*$/i, "")
          .trim()
      : "",
  );
  // Calculation method ("per day" etc.) stored as part of price_note, after a
  // slash: "RM 5 / day". Default is "day". Editing strips it back out.
  const PRICE_PERIODS = ["day", "week", "month", "hour"] as const;
  const [pricePeriod, setPricePeriod] = useState<string>(() => {
    const note = initial?.price_note ?? "";
    return (
      PRICE_PERIODS.find((p) => note.toLowerCase().endsWith(`/ ${p}`)) ?? "day"
    );
  });
  const [contactMethod, setContactMethod] = useState<ContactMethod>(
    initial?.contact_method ?? "whatsapp",
  );
  const [contactValue, setContactValue] = useState(
    initial?.contact_value ?? "",
  );
  // Checked by default on create so the owner's number is used without retyping
  const [useMyNumber, setUseMyNumber] = useState(!isEdit);
  const [files, setFiles] = useState<File[]>([]);
  const [keptImageIds, setKeptImageIds] = useState<string[]>(
    existingImages.map((img) => img.id),
  );
  const [brokenImageIds, setBrokenImageIds] = useState<string[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const keptImages = existingImages.filter(
    (img) => keptImageIds.includes(img.id) && !brokenImageIds.includes(img.id),
  );

  // A stored image that fails to load is useless to the owner — hide it from
  // the form; it is treated as removed on save (not in keptImageIds).
  function markImageBroken(imageId: string) {
    setBrokenImageIds((prev) =>
      prev.includes(imageId) ? prev : [...prev, imageId],
    );
    setKeptImageIds((prev) => prev.filter((id) => id !== imageId));
  }

  function addFiles(selected: FileList) {
    const room = MAX_IMAGES - keptImageIds.length - files.length;
    const next = Array.from(selected).slice(0, Math.max(0, room));
    setFiles([...files, ...next]);
  }

  function removeFile(index: number) {
    setFiles(files.filter((_, i) => i !== index));
  }

  // Drag-to-reorder across the combined strip (existing + new images).
  // Indices run over the unified list: kept images first, then local files.
  function reorder(from: number, to: number) {
    if (from === to) return;
    const keptCount = keptImages.length;
    if (from < keptCount) {
      // Reordering existing images among themselves (position 0 = cover)
      const ids = keptImages.map((img) => img.id);
      const [moved] = ids.splice(from, 1);
      ids.splice(Math.min(to, keptCount - 1), 0, moved);
      setKeptImageIds(ids);
    } else {
      const fromLocal = from - keptCount;
      const next = [...files];
      const [moved] = next.splice(fromLocal, 1);
      const clampedTo = Math.max(0, Math.min(to - keptCount, next.length));
      next.splice(clampedTo, 0, moved);
      setFiles(next);
    }
  }

  function onThumbDragStart(index: number) {
    setDragIndex(index);
  }

  function onThumbDrop(index: number) {
    if (dragIndex !== null) reorder(dragIndex, index);
    setDragIndex(null);
  }

  function toggleImage(imageId: string) {
    const room = MAX_IMAGES - files.length;
    if (keptImageIds.includes(imageId)) {
      setKeptImageIds(keptImageIds.filter((id) => id !== imageId));
    } else if (keptImageIds.length < room) {
      setKeptImageIds([...keptImageIds, imageId]);
    } else {
      setError(`You can keep at most ${MAX_IMAGES} images.`);
    }
  }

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
      setError(
        "Your mobile number can only be used for WhatsApp or SMS contact.",
      );
      setSaving(false);
      return;
    }

    const categoryValue = category === "Other" ? null : category;
    // Store phone contacts in international form (6012...): wa.me links and
    // most SMS handlers need the country code, but users type 012....
    const normalizedContact =
      (contactMethod === "whatsapp" || contactMethod === "sms") &&
      isPhoneNumber(contactValue) &&
      contactValue.replace(/\D/g, "").startsWith("0")
        ? normalizePhone(contactValue)
        : contactValue.trim();
    // price_note from the Rental Type selector: free = "Free", paid =
    // "RM <n> / <period>" (period omitted when blank, e.g. a flat rate)
    const priceNoteValue =
      rentalType === "free"
        ? "Free"
        : priceNote.trim()
          ? `RM ${priceNote.trim()}${pricePeriod ? ` / ${pricePeriod}` : ""}`
          : null;

    // The full ordered image list after this save, in the owner's visual
    // order (kept images follow keptImageIds order, which drag-reordering
    // mutates; new uploads are appended). Used to rewrite sort_order on edit.
    const keptPaths = keptImageIds
      .map((id) => existingImages.find((img) => img.id === id))
      .filter(
        (img): img is ExistingImage =>
          Boolean(img) && !brokenImageIds.includes(img!.id),
      )
      .map((img) => img.storage_path);

    let listingId: string;

    if (isEdit && initial) {
      const { error: updateError } = await supabase
        .from("listings")
        .update({
          title,
          description,
          category: categoryValue,
          price_note: priceNoteValue,
          contact_method: contactMethod,
          ...(useMyNumber ? {} : { contact_value: normalizedContact }),
        })
        .eq("id", initial.id);

      if (updateError) {
        setError(updateError.message);
        setSaving(false);
        return;
      }
      listingId = initial.id!;
    } else if (useMyNumber) {
      // Phone stays private (the schema blocks client reads via a column-level
      // grant): send only the flag and let the server resolve profiles.phone
      // into contact_value.
      const res = await fetch("/api/listings/create-with-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category: categoryValue,
          price_note: priceNoteValue,
          contact_method: contactMethod,
        }),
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
        setError(
          'Please enter your contact handle, or tick "use my mobile number".',
        );
        setSaving(false);
        return;
      }

      const { data: listing, error: insertError } = await supabase
        .from("listings")
        .insert({
          owner_id: user.id,
          title,
          description,
          category: categoryValue,
          price_note: priceNoteValue,
          contact_method: contactMethod,
          contact_value: normalizedContact,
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

    // Upload new images after the kept ones (RLS restricts uploads to your own folder)
    const baseIndex = keptPaths.length;
    const uploadedPaths: string[] = [];
    for (let i = 0; i < Math.min(files.length, MAX_IMAGES - baseIndex); i++) {
      // Compress for web (max 1920px long edge, WebP ~80%) before upload.
      const file = await compressImage(files[i]);
      const path = `${user.id}/${listingId}/${Date.now()}-${i}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, file);

      if (uploadError) {
        setError(`Image upload failed: ${uploadError.message}`);
        setSaving(false);
        return;
      }
      uploadedPaths.push(path);
    }

    if (isEdit) {
      // Rewrite the image list to match what the owner sees: delete removed
      // rows, then renumber everything kept + new in display order.
      const removedIds = existingImages
        .filter((img) => !keptImageIds.includes(img.id))
        .map((img) => img.id);

      if (removedIds.length) {
        await supabase.from("listing_images").delete().in("id", removedIds);
      }
      for (let i = 0; i < keptPaths.length; i++) {
        await supabase
          .from("listing_images")
          .update({ sort_order: i })
          .eq("storage_path", keptPaths[i])
          .eq("listing_id", listingId);
      }
      for (let i = 0; i < uploadedPaths.length; i++) {
        await supabase.from("listing_images").insert({
          listing_id: listingId,
          storage_path: uploadedPaths[i],
          sort_order: baseIndex + i,
        });
      }
    } else {
      for (let i = 0; i < uploadedPaths.length; i++) {
        await supabase.from("listing_images").insert({
          listing_id: listingId,
          storage_path: uploadedPaths[i],
          sort_order: i,
        });
      }
    }

    router.push(`/listings/${listingId}${fromMarker}`);
    router.refresh();
  }

  const contactPlaceholder =
    contactMethod === "email"
      ? "you@upm.edu.my"
      : contactMethod === "telegram"
        ? "@yourhandle"
        : "60123456789";

  const totalImages = keptImageIds.length + files.length;

  // Stored images that fail to load are marked broken and hidden — the owner
  // sees only real photos, and they count as removed on save.

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 460, margin: "0 auto" }}>
      <div className="page-head" style={{ justifyContent: "flex-start" }}>
        <BackButton
          ariaLabel={isEdit ? "Back to My Listings" : "Back to previous page"}
          to={isEdit ? "/my-listings" : undefined}
        />
        <h1 style={{ fontSize: "1.3rem", margin: 0 }}>
          {isEdit ? "Edit Listing" : "List An Item"}
        </h1>
      </div>

      <div className="field">
        <label className="upload-dropzone">
          {files[0] ? (
            <img
              src={URL.createObjectURL(files[0])}
              alt=""
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: "inherit",
              }}
            />
          ) : keptImages[0] ? (
            <img
              src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${keptImages[0].storage_path}`}
              alt=""
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: "inherit",
              }}
            />
          ) : (
            "Upload photo"
          )}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={totalImages >= MAX_IMAGES}
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <p
          style={{
            color: "var(--muted)",
            fontSize: "0.8rem",
            margin: "0.4rem 0 0",
          }}
        >
          Up to {MAX_IMAGES} images
          {totalImages > 0 ? ` · ${totalImages} selected` : ""}
        </p>
      </div>

      {/* Unified thumbnail strip: existing + new photos, drag to reorder.
          Position 0 is the cover. "+ Add photo" sits inline at the end. */}
      <div className="preview-grid" style={{ marginBottom: "1rem" }}>
        {keptImages.map((img, i) => (
          <div
            key={img.id}
            className={`preview-item preview-badge${dragIndex === i ? " dragging" : ""}`}
            draggable
            onDragStart={() => onThumbDragStart(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onThumbDrop(i)}
            onDragEnd={() => setDragIndex(null)}
          >
            <img
              src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${img.storage_path}`}
              alt=""
              onError={() => markImageBroken(img.id)}
            />
            {i === 0 && <span className="cover-badge">Cover</span>}
            <div className="preview-actions">
              <button
                type="button"
                onClick={() => toggleImage(img.id)}
                aria-label="Remove image"
                title="Remove"
                style={{ color: "#dc2626" }}
              >
                ✕
              </button>
            </div>
          </div>
        ))}

        {files.map((file, i) => {
          const unifiedIndex = keptImages.length + i;
          return (
            <div
              key={`${file.name}-${file.lastModified}`}
              className={`preview-item preview-badge${dragIndex === unifiedIndex ? " dragging" : ""}`}
              draggable
              onDragStart={() => onThumbDragStart(unifiedIndex)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => onThumbDrop(unifiedIndex)}
              onDragEnd={() => setDragIndex(null)}
            >
              <img src={URL.createObjectURL(file)} alt="" />
              {unifiedIndex === 0 && <span className="cover-badge">Cover</span>}
              <div className="preview-actions">
                <button
                  type="button"
                  onClick={() => removeFile(i)}
                  aria-label="Remove image"
                  title="Remove"
                  style={{ color: "#dc2626" }}
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}

        {totalImages < MAX_IMAGES && (
          <label
            className="preview-item add-image-tile"
            aria-label="Add another image"
          >
            + Add photo
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>

      <label className="field">
        <span>Item *</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
          placeholder="e.g. Corporate shirt (male, size L)"
        />
      </label>

      <label className="field">
        <span>Description (Optional)</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="Condition, size, what it's good for…"
        />
      </label>

      <div className="field">
        <span>Category *</span>
        <Combobox
          value={category ?? "Other"}
          options={CATEGORY_OPTIONS}
          onChange={(v) => setCategory(v)}
          placeholder="Type to search…"
          ariaLabel="Category"
        />
      </div>

      <div className="field">
        <span>Rental Type *</span>
        <div className="rental-type-row">
          <button
            type="button"
            className={`rental-type-pill${rentalType === "paid" ? " active" : ""}`}
            onClick={() => {
              setRentalType("paid");
              setPriceVisible(true);
              setPriceCollapsing(false);
            }}
          >
            Paid Rental
          </button>
          <button
            type="button"
            className={`rental-type-pill${rentalType === "free" ? " active" : ""}`}
            onClick={() => {
              setRentalType("free");
              setPriceNote("");
              if (priceVisible) {
                // play the collapse animation, then unmount
                setPriceCollapsing(true);
                setTimeout(() => {
                  setPriceVisible(false);
                  setPriceCollapsing(false);
                }, 300);
              }
            }}
          >
            Free Borrowing
          </button>
        </div>
        {priceVisible && (
          <div
            className={`price-input-wrap${priceCollapsing ? " collapsing" : ""}`}
          >
            <div className="price-input-row">
              <span className="price-rm">RM</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={priceNote}
                onChange={(e) => setPriceNote(e.target.value)}
                placeholder="Enter rental price"
                aria-label="Rental price in RM"
              />
              <span className="price-divider">/</span>
              <input
                type="text"
                value={pricePeriod}
                onChange={(e) => setPricePeriod(e.target.value)}
                placeholder="day"
                aria-label="Price calculation method (e.g. day, week, month)"
                className="price-period-input"
              />
            </div>
          </div>
        )}{" "}
      </div>

      <div className="field">
        <span>Contact method *</span>
        <ContactMethodDropdown
          value={contactMethod}
          onChange={(v) => setContactMethod(v)}
          ariaLabel="Contact method"
        />
      </div>

      {!isEdit && PHONE_METHODS.includes(contactMethod) && (
        <label
          className="field checkbox-field"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            margin: "0 0 1rem",
          }}
        >
          <input
            type="checkbox"
            checked={useMyNumber}
            onChange={(e) => setUseMyNumber(e.target.checked)}
            className="round-checkbox"
          />
          <span style={{ marginBottom: 0, fontSize: "0.9rem" }}>
            Use my mobile number
          </span>
        </label>
      )}

      {useMyNumber ? (
        <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
          Your contact information is not displayed publicly. Only authenticated
          users can view and contact you regarding this listing.
        </p>
      ) : (
        <label className="field">
          <span>
            Contact value * (phone number, @handle, or email — not displayed
            publicly)
          </span>
          <input
            value={contactValue}
            onChange={(e) => setContactValue(e.target.value)}
            onBlur={() => {
              // WhatsApp/SMS links need the international form (6012...), but
              // Malaysians type 012... — add the country code on blur.
              if (
                (contactMethod === "whatsapp" || contactMethod === "sms") &&
                isPhoneNumber(contactValue) &&
                contactValue.replace(/\D/g, "").startsWith("0")
              ) {
                setContactValue(normalizePhone(contactValue));
              }
            }}
            required
            placeholder={contactPlaceholder}
          />
        </label>
      )}

      {error && <p className="error-text">{error}</p>}

      <button className="button block" type="submit" disabled={saving}>
        {saving ? "Posting…" : isEdit ? "Save Changes" : "Post"}
      </button>
    </form>
  );
}

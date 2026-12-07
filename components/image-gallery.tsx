"use client";

import { useState } from "react";

/**
 * Simple image gallery: big main image with clickable thumbnails below.
 * Falls back to a placeholder block when the listing has no images.
 */
export function ImageGallery({
  images,
  alt,
}: {
  images: { id: string; url: string }[];
  alt: string;
}) {
  const [active, setActive] = useState(0);

  if (!images.length) {
    return (
      <div
        style={{
          width: "100%",
          aspectRatio: "4 / 3",
          borderRadius: "0.75rem",
          background: "var(--border)",
          display: "grid",
          placeItems: "center",
          color: "var(--muted)",
          marginBottom: "1rem",
        }}
      >
        No photos
      </div>
    );
  }

  return (
    <div style={{ marginBottom: "1rem" }}>
      <img
        src={images[active].url}
        alt={alt}
        style={{
          width: "100%",
          aspectRatio: "4 / 3",
          objectFit: "cover",
          borderRadius: "0.75rem",
        }}
      />
      {images.length > 1 && (
        <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
          {images.map((img, i) => (
            <button
              key={img.id ?? `img-${i}`}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              style={{
                padding: 0,
                border:
                  i === active
                    ? "2px solid var(--brand)"
                    : "2px solid transparent",
                borderRadius: "0.5rem",
                background: "none",
                cursor: "pointer",
              }}
            >
              <img
                src={img.url}
                alt=""
                style={{
                  width: 72,
                  height: 54,
                  objectFit: "cover",
                  borderRadius: "0.4rem",
                  display: "block",
                }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

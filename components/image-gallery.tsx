"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Image gallery: big main image with a thumbnail carousel below.
 * Prev/next arrows are overlaid on the main image (both mobile and
 * desktop) and fade out after a moment of no hover/interaction.
 * The thumbnail strip stays below; selecting a thumb changes the main image.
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
  const [arrowsVisible, setArrowsVisible] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  const showArrows = () => {
    setArrowsVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setArrowsVisible(false), 1600);
  };

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    [],
  );

  // Auto-scroll the thumbnail strip so the active thumb is visible
  // (keyboard arrows / many images can push it off-screen).
  useEffect(() => {
    const strip = stripRef.current;
    const activeBtn = strip?.children[active] as HTMLElement | undefined;
    if (strip && activeBtn) {
      const left =
        activeBtn.offsetLeft - (strip.clientWidth - activeBtn.clientWidth) / 2;
      strip.scrollTo({ left, behavior: "smooth" });
    }
  }, [active]);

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

  const step = (dir: -1 | 1) => {
    setActive((a) => (a + dir + images.length) % images.length);
    showArrows();
  };

  return (
    <div className="gallery" style={{ marginBottom: "1rem" }}>
      {/* Main image with overlaid prev/next arrows. Arrows show on hover or
          touch, then fade out after ~1.6s of no movement. */}
      <div
        className={`gallery-stage${arrowsVisible ? " arrows-visible" : ""}`}
        onMouseEnter={showArrows}
        onMouseMove={showArrows}
        onMouseLeave={() => setArrowsVisible(false)}
        onTouchStart={showArrows}
      >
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
          <>
            <button
              type="button"
              className="gallery-arrow gallery-arrow-prev"
              aria-label="Previous image"
              onClick={() => step(-1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="gallery-arrow gallery-arrow-next"
              aria-label="Next image"
              onClick={() => step(1)}
            >
              ›
            </button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="gallery-strip" ref={stripRef}>
          {images.map((img, i) => (
            <button
              key={img.id ?? `img-${i}`}
              type="button"
              onClick={() => {
                setActive(i);
                showArrows();
              }}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              style={{
                padding: 0,
                border:
                  i === active
                    ? "2px solid var(--brand)"
                    : "2px solid transparent",
                borderRadius: "0.5rem",
                background: "none",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <img
                src={img.url}
                alt=""
                className="gallery-thumb"
                style={{ display: "block" }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Client-side image compression for web uploads.
 *
 * Downscales to a max long edge of 1920px (never upscales) and re-encodes
 * as WebP (~80% quality, JPEG fallback where WebP encoding is unsupported).
 * Typically cuts a phone photo from several MB to a few hundred KB, which
 * is what makes listing pages load fast.
 */

const MAX_LONG_EDGE = 1920;
const QUALITY = 0.8;

/** True when the file's native encoding is already what we'd emit anyway. */
function isWebp(file: File): boolean {
  return file.type === "image/webp";
}

/**
 * Compress an image file for web use.
 * Returns a new File (webp, or jpeg fallback); the original name is kept
 * but the extension is rewritten to match the emitted type.
 * If the file is already WebP and small enough, it is returned unchanged.
 */
export async function compressImage(file: File): Promise<File> {
  // WebP at a reasonable size is already web-ready — skip re-encoding.
  if (isWebp(file) && file.size <= 2 * 1024 * 1024) return file;

  const bitmap = await loadImage(file);

  const longEdge = Math.max(bitmap.width, bitmap.height);
  const scale = longEdge > MAX_LONG_EDGE ? MAX_LONG_EDGE / longEdge : 1;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  // Nothing to do: small file, native format already fine, no resize needed.
  if (scale === 1 && isWebp(file)) {
    closeBitmap(bitmap);
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    closeBitmap(bitmap);
    return file; // can't compress without a canvas — upload original
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  closeBitmap(bitmap);

  // Prefer WebP; fall back to JPEG for browsers whose canvas can't encode it.
  // Note: an unsupported type doesn't produce null — per spec the canvas
  // falls back to PNG, which can be larger than the source. So we must
  // check the returned blob's type, not just whether it exists (Safari
  // < 18 does exactly this for image/webp).
  let blob = await canvasToBlob(canvas, "image/webp", QUALITY);
  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", QUALITY);
  }
  const type = blob?.type === "image/webp" ? "image/webp" : "image/jpeg";
  if (!blob || blob.size >= file.size) return file; // compression didn't help

  const ext = type === "image/webp" ? ".webp" : ".jpg";
  const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
  return new File([blob], `${baseName}${ext}`, { type });
}

function loadImage(file: File): Promise<ImageBitmap> {
  // createImageBitmap is the fast path; fall back to an <img> element for
  // older browsers that lack it (e.g. Safari < 15).
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file);
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img as unknown as ImageBitmap);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image file"));
    };
    img.src = url;
  });
}

/** ImageBitmap has close(); the <img> fallback doesn't. */
function closeBitmap(bitmap: ImageBitmap): void {
  if (typeof bitmap.close === "function") bitmap.close();
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob),
      type,
      quality,
    );
  });
}

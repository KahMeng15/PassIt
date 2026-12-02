import type { ContactMethod, Listing } from "@/types/database.types";

export const CONTACT_METHODS: { value: ContactMethod; label: string }[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "telegram", label: "Telegram" },
  { value: "email", label: "Email" },
];

export const LISTING_STATUS_LABELS: Record<Listing["status"], string> = {
  available: "Available",
  unavailable_temp: "Temporarily unavailable",
  unavailable_perm: "Permanently unavailable",
  stale: "Stale (needs confirmation)",
};

/** Build a deep link that opens the lender's preferred contact channel. */
export function contactLink(method: ContactMethod, value: string, listing: Listing): string {
  const message = encodeURIComponent(
    `Hi! I saw your "${listing.title}" listing on PassIt. Is it still available?`,
  );

  switch (method) {
    case "whatsapp":
      // wa.me expects digits only (country code + number, no + or spaces)
      return `https://wa.me/${value.replace(/\D/g, "")}?text=${message}`;
    case "sms":
      return `sms:${value}?&body=${message}`;
    case "telegram":
      const handle = value.replace(/^@/, "");
      return `https://t.me/${handle}`;
    case "email":
      return `mailto:${value}?subject=${encodeURIComponent(`PassIt: ${listing.title}`)}&body=${message}`;
  }
}

/** Public URL for a path in the listing-images storage bucket. */
export function storagePublicUrl(supabaseUrl: string, storagePath: string): string {
  return `${supabaseUrl}/storage/v1/object/public/listing-images/${storagePath}`;
}

import type { ContactMethod, Listing } from "@/types/database.types";

// ============ Signup constants ============

/** Base UPM email domain; any subdomain (e.g. student.upm.edu.my) is allowed. */
export const ALLOWED_DOMAIN = "upm.edu.my";

/**
 * Check an email's domain against ALLOWED_DOMAIN, including subdomains.
 * Exact match or "*.upm.edu.my" pass; lookalikes like "evilupm.edu.my" or
 * "upm.edu.my.evil.com" do not.
 */
export function isUpmEmail(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase().trim();
  if (!domain) return false;
  return domain === ALLOWED_DOMAIN || domain.endsWith(`.${ALLOWED_DOMAIN}`);
}

/** Student year options shown in the signup completion form. */
export const STUDENT_YEARS = [
  "Year 1",
  "Year 2",
  "Year 3",
  "Year 4",
  "Year 5+",
  "Postgraduate",
  "Exchange student",
] as const;

/** UPM faculties for the signup dropdown. */
export const UPM_FACULTIES = [
  "Faculty of Agriculture",
  "Faculty of Forestry & Environment",
  "Faculty of Engineering",
  "Faculty of Science",
  "Faculty of Veterinary Medicine",
  "Faculty of Medicine & Health Sciences",
  "Faculty of Biotechnology & Biomolecular Sciences",
  "Faculty of Computer Science & Information Technology",
  "Faculty of Food Science & Technology",
  "Faculty of Human Ecology",
  "Faculty of Economics & Management",
  "Faculty of Business & Economics",
  "Faculty of Educational Studies",
  "Faculty of Modern Languages & Communication",
  "Faculty of Design & Architecture",
  "Institute of Advanced Technology (ITMA)",
  "Institute of Tropical Forestry & Forest Products (INTROP)",
] as const;

/** Sentinel value for students living off campus; has no blocks. */
export const OFF_CAMPUS = "Off-campus accommodation";

/** UPM residential colleges. "Off-campus accommodation" has no blocks. */
export const UPM_COLLEGES = [
  "Chancellor College (Kolej Canselor)",
  "Sultan Alaeddin Suleiman Shah College (KOSASS)",
  "Kolej Pendeta Za'ba (KPZ)",
  "Kolej Tun Dr Ismail (KTDI)",
  "Tenth College (K10)",
  "Twelfth College (K12)",
  "Fourteenth College (K14)",
  "Tan Sri Aishah Ghani College (KTAG)",
  "Tan Sri Mustaffa Babjee College (KMB)",
  "Sri Rajang College (UPMS, Bintulu Campus)",
  "KMR OnePUTRA Residence",
  OFF_CAMPUS,
] as const;


/** Colleges picker IDs mapped to profile.college names (shared by the feed
    filter and the /colleges page so both stay in sync). */
export const COLLEGE_OPTIONS: { id: string; name: string }[] = [
  { id: "kc", name: "Chancellor College (Kolej Canselor)" },
  { id: "kosass", name: "Sultan Alaeddin Suleiman Shah College (KOSASS)" },
  { id: "kpz", name: "Kolej Pendeta Za'ba (KPZ)" },
  { id: "ktdi", name: "Kolej Tun Dr Ismail (KTDI)" },
  { id: "k10", name: "Tenth College (K10)" },
  { id: "k12", name: "Twelfth College (K12)" },
  { id: "k14", name: "Fourteenth College (K14)" },
  { id: "ktag", name: "Tan Sri Aishah Ghani College (KTAG)" },
  { id: "kmb", name: "Tan Sri Mustaffa Babjee College (KMB)" },
  { id: "upms", name: "Sri Rajang College (UPMS, Bintulu Campus)" },
];

/** Short-form labels for filter chips (K14, KTDI, …). */
export const COLLEGE_SHORT: Record<string, string> = {
  kc: "KC",
  kosass: "KOSASS",
  kpz: "KPZ",
  ktdi: "KTDI",
  k10: "K10",
  k12: "K12",
  k14: "K14",
  ktag: "KTAG",
  kmb: "KMB",
  upms: "UPMS",
};

/** Blocks per residential college; off-campus students don't pick a block. */
export const COLLEGE_BLOCKS: Record<string, readonly string[]> = {
  // KTDI (merged with former Kolej Kedua & Kelima)
  "Kolej Tun Dr Ismail (KTDI)": [
    // Original KTDI — flowers, Lembah zone
    "Mawar",
    "Melati",
    // Former Kolej Kedua — birds
    "Merpati",
    "Enggang",
    "Rajawali",
    "Rajaudang",
    "Helang",
    // Former Kolej Kelima — freshwater fish
    "Jelawat",
    "Kalui",
    "Kelah",
  ],
  // KC (merged with former Kolej Keenam)
  "Chancellor College (Kolej Canselor)": [
    // Original KC — rice varieties
    "Murni",
    "Masria",
    "Malinja",
    "Mahsuri",
    // Former Kolej Keenam — fruits
    "Cermai",
    "Delima",
    "Keranji",
    "Salak",
  ],
  // KOSASS (merged with former Kolej Tun Perak)
  "Sultan Alaeddin Suleiman Shah College (KOSASS)": [
    "Rusa",
    "Kijang",
    "Seladang",
    "Napuh",
    "Pelanduk",
    "Blok A",
    "Blok B",
    "Blok C",
    "Blok D",
  ],
  "Kolej Pendeta Za'ba (KPZ)": [
    "Arif",
    "Bestari",
    "Bijaksana",
    "Cendekiawan",
    "Pintar",
  ],
  "Tan Sri Mustaffa Babjee College (KMB)": [
    "Blok A",
    "Blok B",
    "Blok C",
    "Blok D",
  ],
  "Tenth College (K10)": ["Blok A", "Blok B", "Blok C", "Blok D"],
  // Serumpun zone — alphanumeric, L = Lelaki (male), P = Perempuan (female)
  "Twelfth College (K12)": ["L1", "L2", "L3", "P1", "P2", "P3"],
  "Fourteenth College (K14)": ["L1", "L2", "L3", "P1", "P2", "P3"],
  "Tan Sri Aishah Ghani College (KTAG)": ["L1", "L2", "L3", "P1", "P2", "P3"],
  "Sri Rajang College (UPMS, Bintulu Campus)": [
    "Blok 1",
    "Blok 2",
    "Blok 3",
    "Blok 4",
    "Blok 5",
    "Blok 6",
    "Blok 7",
    "Blok 8",
    "Blok 9",
    "Blok 10",
  ],
  // KMR OnePUTRA Residence (private-managed, UPM Holdings)
  "KMR OnePUTRA Residence": ["Resak", "Kempas", "Merbau", "Cengal", "Kemuning"],
  [OFF_CAMPUS]: [],
};

export const CONTACT_METHODS: { value: ContactMethod; label: string }[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "telegram", label: "Telegram" },
  { value: "email", label: "Email" },
];

/** Categories on listings. Shared by the create/edit form and the feed
 * filters so filtering always matches what listings actually save. */
export const CATEGORY_OPTIONS = [
  "Clothing",
  "Electronics",
  "Books",
  "Sports",
  "Kitchen",
  "Tools",
  "Other",
] as const;

export const LISTING_STATUS_LABELS: Record<Listing["status"], string> = {
  available: "Available",
  unavailable_temp: "Temporarily unavailable",
  unavailable_perm: "Permanently unavailable",
  stale: "Stale (needs confirmation)",
};

/**
 * Decide whether a contact value is a phone number or a username/handle.
 * A value is treated as a phone number when, ignoring "+", "-", spaces and
 * parentheses, it contains only digits (e.g. "012-345 6789", "+60123456789").
 * Anything with letters (e.g. "@john.doe", "john_doe") is a username.
 */
export function isPhoneNumber(value: string): boolean {
  return /^\+?[\d\s\-()]+$/.test(value.trim()) && /\d/.test(value);
}

/**
 * Normalize a phone number to international digits for wa.me, which requires
 * country code + number with no "+", spaces or leading trunk "0". The app is
 * Malaysia-only, so a number entered as "0123456789" becomes "60123456789".
 * Numbers already in international form ("+60123456789", "60123456789") pass
 * through unchanged.
 */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("0")) return `60${digits.slice(1)}`;
  return digits;
}

/** Build a deep link that opens the lender's preferred contact channel. */
export function contactLink(
  method: ContactMethod,
  value: string,
  listing: Listing,
): string {
  const message = encodeURIComponent(
    `Hi! I saw your "${listing.title}" listing on PassIt. Is it still available?`,
  );

  switch (method) {
    case "whatsapp":
      // wa.me expects digits only (country code + number, no + or spaces)
      return `https://wa.me/${normalizePhone(value)}?text=${message}`;
    case "sms":
      return `sms:${value.replace(/[\s\-()]/g, "")}?&body=${message}`;
    case "telegram": {
      const handle = value.replace(/^@/, "");
      return `https://t.me/${handle}`;
    }
    case "email":
      return `mailto:${value}?subject=${encodeURIComponent(`PassIt: ${listing.title}`)}&body=${message}`;
  }
}

/** Public URL for a path in the listing-images storage bucket. */
export function storagePublicUrl(
  supabaseUrl: string,
  storagePath: string,
): string {
  return `${supabaseUrl}/storage/v1/object/public/listing-images/${storagePath}`;
}

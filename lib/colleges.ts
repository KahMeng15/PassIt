/**
 * Shared college data for the /colleges browse screen and the signup
 * college/block step. The signup profile stores full-name strings from
 * lib/constants.ts (UPM_COLLEGES / COLLEGE_BLOCKS); this maps each of
 * those to the short id + abbreviation used for logo files in
 * public/colleges/<id>.webp.
 */
export const COLLEGE_META: {
  id: string;
  name: string;
  abbr: string;
  /** Full name as stored on profiles; matches lib/constants UPM_COLLEGES. */
  fullName: string;
}[] = [
  {
    id: "kc",
    name: "Kolej Canselor",
    abbr: "KC",
    fullName: "Chancellor College (Kolej Canselor)",
  },
  {
    id: "k14",
    name: "Kolej Empat Belas",
    abbr: "K14",
    fullName: "Fourteenth College (K14)",
  },
  {
    id: "kpz",
    name: "Kolej Pendeta Za'ba",
    abbr: "KPZ",
    fullName: "Kolej Pendeta Za'ba (KPZ)",
  },
  {
    id: "ktdi",
    name: "Kolej Tun Dr Ismail",
    abbr: "KTDI",
    fullName: "Kolej Tun Dr Ismail (KTDI)",
  },
  {
    id: "upms",
    name: "Kolej Sri Rajang (Bintulu)",
    abbr: "UPMS",
    fullName: "Sri Rajang College (UPMS, Bintulu Campus)",
  },
  {
    id: "kosass",
    name: "Kolej Sultan Alaeddin Suleiman Shah",
    abbr: "KOSASS",
    fullName: "Sultan Alaeddin Suleiman Shah College (KOSASS)",
  },
  {
    id: "k12",
    name: "Kolej Dua Belas",
    abbr: "K12",
    fullName: "Twelfth College (K12)",
  },
  {
    id: "ktag",
    name: "Kolej Tan Sri Aishah Ghani",
    abbr: "KTAG",
    fullName: "Tan Sri Aishah Ghani College (KTAG)",
  },
  {
    id: "k10",
    name: "Kolej Sepuluh",
    abbr: "K10",
    fullName: "Tenth College (K10)",
  },
  {
    id: "kmb",
    name: "Kolej Tan Sri Mustaffa Babjee",
    abbr: "KMB",
    fullName: "Tan Sri Mustaffa Babjee College (KMB)",
  },
];

/** Wide wordmark logos (ktdi) use "contain" so they aren't cropped. */
export const WIDE_LOGOS = ["ktdi"];

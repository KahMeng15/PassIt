// Placeholder until you run `npm run db:types` against a real Supabase project.
// Generated types let the Supabase clients autocomplete table columns.
// For now this matches supabase/migrations/0001_init.sql.

export type ContactMethod = "whatsapp" | "sms" | "telegram" | "email";
export type ListingStatus =
  "available" | "unavailable_temp" | "unavailable_perm" | "stale";
export type ConfirmationResult = "available" | "temp" | "perm";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  student_year: string | null;
  faculty: string | null;
  college: string | null;
  block: string | null;
  profile_completed: boolean;
  created_at: string;
};

export type Listing = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  price_note: string | null;
  category: string | null;
  contact_method: ContactMethod;
  contact_value: string;
  status: ListingStatus;
  unavailable_until: string | null;
  last_confirmed_at: string;
  created_at: string;
  updated_at: string;
};

export type ListingImage = {
  id: string;
  listing_id: string;
  storage_path: string;
  sort_order: number;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at">;
        Update: Partial<Profile>;
      };
      listings: {
        Row: Listing;
        Insert: Omit<
          Listing,
          "id" | "created_at" | "updated_at" | "last_confirmed_at"
        >;
        Update: Partial<Listing>;
      };
      listing_images: {
        Row: ListingImage;
        Insert: Omit<ListingImage, "id" | "created_at">;
        Update: Partial<ListingImage>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      contact_method: ContactMethod;
      listing_status: ListingStatus;
    };
  };
};

# PassIt — Hackathon Plan

## 1. Concept

**PassIt** is a rental/borrowing listing platform for students. Students often need items only once or rarely (a corporate shirt for one event, a tripod, a mic) — buying them wastes money and creates clutter. PassIt lets students list items they own for rent and browse items others are offering, so lenders earn a little side money and borrowers avoid buying things they'll never use again.

**Key principle:** PassIt is a *listing* platform only. It does not handle payments or transactions — borrowers contact lenders directly through a chosen contact medium (WhatsApp, SMS, Telegram, or email).

## 2. Product decisions

- **Platform:** Responsive web app (mobile-first design, works in any phone browser).
- **Stack:** Next.js on **Vercel** (frontend) + **Supabase** (Postgres, Auth, Storage, Edge Functions).
- **Auth:** Passwordless email OTP via Supabase Auth — users enter their `*@upm.edu.my` email and type the 6-digit code emailed to them; no passwords to remember. Hard gate rejects non-UPM domains (client-side + server-side). Sessions last 30 days before re-authentication.
- **Dual roles:** Every user can be both a lender (list items) and a borrower (browse & contact).

### Team & responsibilities

| Member | Role |
|---|---|
| **Kah Meng** | Backend: auth & user management (email OTP auth, UPM domain gate, profiles, RLS on user data) |
| **Qaiyyum** | Backend: listings (listings schema, images/storage, availability system, cron email job) |
| **Sarah** | Initial frontend design (all screens) and frontend coding for listings (create/edit form, browse feed, item detail) |
| **Jana** | Review of frontend design; frontend coding for user management (auth screens, availability nudge UI, profile) |

## 3. Feature scope

### MVP (must-haves)

1. **Authentication**
   - Passwordless email OTP (Supabase): enter UPM email → 6-digit code by email → signed in.
   - Hard gate: reject sign-in if email domain is not `upm.edu.my` (checked client-side, in the auth callback, and in middleware — non-UPM sessions are signed out and redirected with a clear error).
   - 30-day refresh-token sessions: users stay signed in on a device for a month.

2. **Item listings**
   - Create a listing: title, description, up to **5 images** (Supabase Storage), rental price note (free text / optional), and a **contact method** (WhatsApp / SMS / Telegram / Email — with the actual handle/number stored).
   - Mark item as **temporarily unavailable (with a date)** or **permanently unavailable**.
   - Edit / delete own listings.

3. **Browse & search**
   - Home feed of available items, with search (title/description) and filters (category, availability, contact method).
   - Item detail page with image gallery and a "Contact lender" button (deep links: `wa.me`, `mailto:`, `sms:`, `t.me`).

4. **Availability checks ("is this still available?")**
   - **In-app nudge:** when a lender logs in, show a prompt listing their active items: "Is this still available?" with Yes / Temporarily unavailable (date picker) / Permanently unavailable.
   - **Email prompt:** scheduled job (Vercel Cron → Supabase Edge Function) emails lenders every N days (e.g. 14) asking them to confirm. Items not confirmed after a grace period get marked **stale** and are hidden from the browse feed (but still visible to the owner).

### Nice-to-haves (stretch goals)

5. **Saved items** — bookmark/favorite listings.
6. **User profiles** — display name, avatar (optional), joined date, and their public listings.
7. **Ratings** — simple thumbs-up / star ratings on lenders after contact (honor-system based, since transactions happen off-platform).
8. **Categories/tags** — shirts & uniforms, electronics, tripods & mics, books, sports gear, etc.

### Explicitly out of scope

- Payments, bookings, calendars, in-app chat, dispute resolution. PassIt only surfaces listings and a contact button.

## 4. Architecture

```
Browser (Next.js, responsive, mobile-first)
        │
        ▼
Vercel (hosting, SSR/ISR pages, Vercel Cron triggers)
        │
        ▼
Supabase
  ├─ Auth (passwordless email OTP + email-domain restriction)
  ├─ Postgres (users, listings, images, availability checks)
  ├─ Storage (listing images, max 5 per item)
  ├─ Edge Functions (availability-check email sender)
  └─ RLS policies (users only edit own listings; public read of active listings)
```

- **Vercel Cron** hits a Supabase Edge Function daily: it finds items whose last confirmation is older than the check interval, emails the lender (via Brevo), and flags items as stale if unconfirmed past the grace period.
- Emails are transactional only (availability confirmation, welcome) — no marketing.

## 5. Data model (draft)

| Table | Key fields |
|---|---|
| `profiles` | `id` (auth uid), `email`, `full_name`, `avatar_url`, `created_at` |
| `listings` | `id`, `owner_id` → profiles, `title`, `description`, `contact_method` (enum: whatsapp/sms/telegram/email), `contact_value`, `status` (available / unavailable_temp / unavailable_perm / stale), `unavailable_until` (date, nullable), `last_confirmed_at`, `created_at` |
| `listing_images` | `id`, `listing_id`, `storage_path`, `sort_order` (enforce ≤ 5 in app logic + trigger) |
| `availability_confirmations` | `id`, `listing_id`, `confirmed_at`, `result` (available / temp / perm) |
| `favorites` *(stretch)* | `user_id`, `listing_id` |
| `ratings` *(stretch)* | `listing_id`, `rater_id`, `score` |

**RLS:** read allowed for `status = available`; insert/update/delete restricted to `owner_id = auth.uid()`.

## 6. Build plan / milestones

| # | Milestone | Owner(s) | Notes |
|---|---|---|---|
| 1 | Project setup | **Kah Meng** | Next.js (App Router) + Supabase client, deploy to Vercel, env vars |
| 2 | Auth | **Kah Meng** (backend) + **Jana** (frontend) | Passwordless email OTP, UPM email-domain gate, profile row auto-created on first sign-in; Jana builds sign-in screens & error states |
| 3 | Listings CRUD | **Qaiyyum** (backend) + **Sarah** (frontend) | Create/edit/delete form, Supabase Storage image upload (≤5), contact method picker |
| 4 | Browse experience | **Qaiyyum** (queries/filters API) + **Sarah** (feed, item detail, contact deep links) | Feed with image cards, search + filters |
| 5 | Availability system | **Qaiyyum** (status model, stale logic) + **Jana** (in-app nudge UI on login) | Temp w/ date, permanent, stale-item auto-hide |
| 6 | Email availability checks | **Qaiyyum** (Edge Function + cron) + **Kah Meng** (email auth/links) | Vercel Cron + Supabase Edge Function + Brevo, confirmation links back into the app |
| 7 | Stretch | **Sarah** (favorites, categories UI) + **Jana** (profiles, ratings UI) + **Kah Meng/Qaiyyum** (backend) | Favorites, profiles, ratings, categories |
| 8 | Polish & review | **Jana** (design review) + all | Mobile-first styling pass, empty states, demo seed data, README + demo script |

## 7. Anti-scam stance (why the UPM gate matters)

- Only `@upm.edu.my` accounts can sign in (verified via OTP email) — no anonymous outsiders.
- No payments inside the app means PassIt never touches money, which cuts the biggest scam surface.
- Contact happens via verified personal channels (WhatsApp/Telegram/etc.), so users can see who they're talking to.
- Future hardening: report-listing button, rating-based trust signals.

## 8. Open questions

- Exact UPM domain(s): `upm.edu.my` only, or also student subdomains (e.g. `student.upm.edu.my`)?
- Should pricing be a required field or fully free-text ("free", "RM5/day", "negotiable")?
- Availability check cadence: 7 vs 14 days, and how long before an unconfirmed item goes stale?
- Custom domain name for the Vercel deployment?

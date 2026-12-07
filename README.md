# PassIt

A rental/borrowing listing platform for UPM students. List items you own for rent, borrow items you only need once. **Listing-only** — no payments; borrowers contact lenders directly via WhatsApp / SMS / Telegram / Email.

See `plan.md` for the full product plan, team roles, and milestones.

## Stack

- **Next.js 15** (App Router) on **Vercel**
- **Supabase** — Postgres, Auth (email OTP, passwordless), Storage, RLS
- **Vercel Cron** → availability-check emails (Brevo)

## Getting started

### 1. Prerequisites

- Node.js 20+
- A Supabase account (free tier is fine) — [supabase.com](https://supabase.com)

### 2. Set up the Supabase project

1. Create a new project at supabase.com.
2. Run the schema: open **SQL Editor** in the Supabase dashboard, paste the contents of `supabase/migrations/0001_init.sql`, and run it. This creates all tables, enums, RLS policies, the profile auto-create trigger, the ≤5-images trigger, the public `listing-images` storage bucket, the signup-completion profile fields, contact privacy (private `phone` + `contact_value`), and the `listing_contact_href` deep-link RPC.
3. Enable Email OTP (passwordless): **Authentication → Providers → Email** is on by default. Turn **off** "Confirm email" for the native OTP flow (the OTP _is_ the confirmation) and make sure "Enable Signup" allows users to sign in without a password. Auth emails come from Supabase's built-in SMTP — add custom SMTP (Brevo) under **Authentication → Emails → SMTP Settings** so the 6-digit codes land reliably in UPM inboxes: host `smtp-relay.brevo.com`, port `587`, username = your Brevo login email, password = your Brevo **SMTP key** (`xsmtpsib-...`, not the API key), sender = your verified Brevo sender.
4. Under **Authentication → URL Configuration**, add `http://localhost:3000/auth/callback` to the redirect allow-list for local testing, and your production URL when deployed.
5. Set session length: **Authentication → Sessions** — access token 1 hour (auto-refreshed invisibly), refresh token expiry **30 days** so users stay signed in for a month before re-authenticating.
6. Copy your project URL and anon key: **Project Settings → API**.

### 3. Configure env vars (Supabase API keys)

1. In the Supabase dashboard: **Project Settings → API**.
2. Copy the **Project URL** → this is `NEXT_PUBLIC_SUPABASE_URL`.
3. Copy the **anon public key** (Project API keys → `anon` / `public`) → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Safe to expose in the browser; RLS is what actually protects the data.
4. The **service_role** key is server-only — used later by the cron job, never in `NEXT_PUBLIC_*` vars or client code.

```bash
cp .env.example .env.local
# .env.local (gitignored — never commit keys):
# NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
# NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
```

### 4. Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. Sign-in is email OTP: enter a `@upm.edu.my` address, Supabase emails a 6-digit code, enter it to sign in. No passwords. For local testing, either use your own UPM email or temporarily loosen the gate in `app/(auth)/login/page.tsx` + `app/(auth)/auth/callback/route.ts` (don't commit that change!).

New users are redirected to `/signup/complete` after their first sign-in to finish their profile (name, optional phone, year, faculty, college, block).

## Project structure

```
app/
  page.tsx                    Home feed (browse + search)      — Milestone 4
  (auth)/login/               Sign-in screen (email OTP)        — Milestone 2
  (auth)/auth/callback/       Magic-link callback + UPM gate    — Milestone 2
  listings/new/               Create-listing form              — Milestone 3
  listings/[id]/              Item detail + contact deep links — Milestone 4
  listings/[id]/edit/         Edit listing (stub)              — Milestone 3
  my-listings/                Owner view + availability nudge  — Milestone 5
  profile/                    Profile page (stub)              — Stretch
  api/availability-check/     Cron endpoint (stub)             — Milestone 6
components/                   Shared components
lib/
  supabase/client.ts          Browser-side Supabase client
  supabase/server.ts          Server-side Supabase client (RSC/routes)
  auth.ts                     getSession() helper
  constants.ts                Colleges/blocks/years/faculties, contact deep links, storage URL helper
supabase/migrations/          SQL schema + RLS
types/database.types.ts       DB types (placeholder — regenerate, see below)
```

**Conventions**

- Use the server client (`await createClient()` from `lib/supabase/server`) in Server Components/route handlers, and `createClient()` from `lib/supabase/client` in `"use client"` components.
- Types live in `types/database.types.ts`. After your Supabase project has the schema, regenerate with `npx supabase gen types typescript --project-ref <ref> --schema public > types/database.types.ts` (or `npm run db:types` with a local Supabase).
- Pages that need sign-in are already gated in `middleware.ts` (`PROTECTED_ROUTES`).

## Who works on what (starting points)

| Member                                | Files to start from                                                                                                                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Kah Meng** — auth & user management | `app/(auth)/auth/callback/route.ts` (UPM gate — done, verify it), `app/(auth)/login/page.tsx` (OTP flow), `middleware.ts`, profile auto-create trigger in `0001_init.sql`. Test with a real UPM email. |
| **Qaiyyum** — listings backend        | `supabase/migrations/0001_init.sql` (schema done), `app/api/availability-check/route.ts` (stub with TODOs), storage upload logic in `app/listings/new/page.tsx`.                                       |
| **Sarah** — listings frontend         | `app/page.tsx` (feed — add search/filters), `app/listings/[id]/page.tsx` (gallery + wire up `contactLink()` from `lib/constants.ts`), `app/listings/new/page.tsx` (polish form, previews).             |
| **Jana** — user mgmt frontend         | `app/(auth)/login/page.tsx` (error states — done, polish), `app/my-listings/page.tsx` (build the availability nudge UI — TODOs marked), `app/profile/page.tsx`.                                        |

Every TODO in the code is tagged with a milestone number that maps to the table in `plan.md` §6.

## Deployment

1. Push to GitHub → import the repo in Vercel.
2. Add the env vars from `.env.example` in Vercel project settings (plus `SUPABASE_SERVICE_ROLE_KEY` for the cron job — Project Settings → API → service_role).
3. `vercel.json` already schedules the daily availability-check cron at 09:00 UTC.

## Notes / open questions

Tracked in `plan.md` §8 — resolve before demo day: exact UPM domain(s), pricing required vs free-text, check cadence (7 vs 14 days), custom domain.

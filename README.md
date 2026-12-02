# PassIt

A rental/borrowing listing platform for UPM students. List items you own for rent, borrow items you only need once. **Listing-only** — no payments; borrowers contact lenders directly via WhatsApp / SMS / Telegram / Email.

See `plan.md` for the full product plan, team roles, and milestones.

## Stack

- **Next.js 15** (App Router) on **Vercel**
- **Supabase** — Postgres, Auth (Google OAuth), Storage, RLS
- **Vercel Cron** → availability-check emails (Resend)

## Getting started

### 1. Prerequisites

- Node.js 20+
- A Supabase account (free tier is fine) — [supabase.com](https://supabase.com)

### 2. Set up the Supabase project

1. Create a new project at supabase.com.
2. Run the schema: open **SQL Editor** in the Supabase dashboard, paste the contents of `supabase/migrations/0001_init.sql`, and run it. This creates all tables, enums, RLS policies, the profile auto-create trigger, the ≤5-images trigger, and the public `listing-images` storage bucket.
3. Enable Google OAuth: **Authentication → Providers → Google**. You'll need an OAuth client from [Google Cloud Console](https://console.cloud.google.com/apis/credentials) with redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`. Restrict the Google OAuth consent screen to your team for now.
4. Copy your project URL and anon key: **Project Settings → API**.

### 3. Configure env vars

```bash
cp .env.example .env.local
# fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### 4. Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. Sign in requires a `@upm.edu.my` Google account — for local testing, either add your own UPM account or temporarily loosen the gate in `app/(auth)/auth/callback/route.ts` (don't commit that change!).

## Project structure

```
app/
  page.tsx                    Home feed (browse + search)      — Milestone 4
  (auth)/login/               Sign-in screen                   — Milestone 2
  (auth)/auth/callback/       OAuth callback + UPM domain gate — Milestone 2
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
  constants.ts                Contact methods, deep-link builder, storage URL helper
supabase/migrations/          SQL schema + RLS
types/database.types.ts       DB types (placeholder — regenerate, see below)
```

**Conventions**

- Use the server client (`await createClient()` from `lib/supabase/server`) in Server Components/route handlers, and `createClient()` from `lib/supabase/client` in `"use client"` components.
- Types live in `types/database.types.ts`. After your Supabase project has the schema, regenerate with `npx supabase gen types typescript --project-ref <ref> --schema public > types/database.types.ts` (or `npm run db:types` with a local Supabase).
- Pages that need sign-in are already gated in `middleware.ts` (`PROTECTED_ROUTES`).

## Who works on what (starting points)

| Member | Files to start from |
|---|---|
| **Kah Meng** — auth & user management | `app/(auth)/auth/callback/route.ts` (UPM gate — done, verify it), `middleware.ts`, profile auto-create trigger in `0001_init.sql`. Test with a real UPM Google account. |
| **Qaiyyum** — listings backend | `supabase/migrations/0001_init.sql` (schema done), `app/api/availability-check/route.ts` (stub with TODOs), storage upload logic in `app/listings/new/page.tsx`. |
| **Sarah** — listings frontend | `app/page.tsx` (feed — add search/filters), `app/listings/[id]/page.tsx` (gallery + wire up `contactLink()` from `lib/constants.ts`), `app/listings/new/page.tsx` (polish form, previews). |
| **Jana** — user mgmt frontend | `app/(auth)/login/page.tsx` (error states — done, polish), `app/my-listings/page.tsx` (build the availability nudge UI — TODOs marked), `app/profile/page.tsx`. |

Every TODO in the code is tagged with a milestone number that maps to the table in `plan.md` §6.

## Deployment

1. Push to GitHub → import the repo in Vercel.
2. Add the env vars from `.env.example` in Vercel project settings (plus `SUPABASE_SERVICE_ROLE_KEY` for the cron job — Project Settings → API → service_role).
3. `vercel.json` already schedules the daily availability-check cron at 09:00 UTC.

## Notes / open questions

Tracked in `plan.md` §8 — resolve before demo day: exact UPM domain(s), pricing required vs free-text, check cadence (7 vs 14 days), custom domain.

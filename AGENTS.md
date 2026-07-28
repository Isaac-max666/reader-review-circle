# AGENTS.md

Architecture and conventions for the Readers Review Circle codebase, for future agents/contributors.

## Overview

A TanStack Start (React 19 + TanStack Router, SSR) book-review site with:

- Static/mock content for review listings (`src/lib/site-data.ts`) — no database needed for reads.
- A single dynamic write path: the "Submit Your Book" form (`src/routes/submit.tsx`), which uploads
  a manuscript file and stores submission metadata.

## Key directories

- `src/routes/` — file-based routes. Notable ones:
  - `index.tsx`, `about.tsx`, `contact.tsx`, `blog.tsx` — static marketing/content pages.
  - `reviews.tsx`, `reviews.best-of-2024.tsx` — review listing pages backed by static data in
    `src/lib/site-data.ts` (no DB).
  - `submit.tsx` — book submission form; posts to the `netlify/functions/submit-book.ts` function.
  - `sitemap[.]xml.ts` — generates `/sitemap.xml`.
  - `__root.tsx` — root layout, head/meta tags, JSON-LD, error/not-found components.
- `src/components/site/` — Header, Footer, Section — site chrome shared across routes.
- `src/components/ui/` — shadcn/ui components (Radix-based), generated via the shadcn CLI
  originally; treat as vendored, edit sparingly.
- `db/schema.ts` — Drizzle ORM table definitions (Netlify Database / Postgres).
- `db/index.ts` — Drizzle client using the Netlify Database adapter (`drizzle-orm/netlify-db`).
- `drizzle.config.ts` — Drizzle Kit config; `out` points at `netlify/database/migrations` so
  Netlify applies generated migrations automatically on deploy.
- `netlify/functions/submit-book.ts` — Netlify Function handling book submissions: validates the
  form payload with Zod, stores the uploaded file in Netlify Blobs (store name
  `"book-submissions"`), and inserts a row into `book_submissions` via Drizzle.
- `supabase/` (removed) — see migration notes below; the original SQL migrations are referenced in
  git history / `db/schema.ts` comments only.

## Supabase → Netlify Database migration

The original Lovable-generated project used Supabase for:

1. **Auth** — a lightweight bearer-token middleware (`auth-attacher.ts` client-side,
   `auth-middleware.ts` server-side) that just forwarded a Supabase session token on server-function
   calls. Nothing in the app actually required an authenticated user (no user accounts, profiles,
   or protected routes) — it was infrastructure Lovable scaffolds by default. **This was removed
   entirely** rather than reimplemented, since it added no functional value here. If real user
   accounts are needed later, use Netlify Identity or a purpose-built auth provider instead of
   re-adding Supabase auth.
2. **Postgres storage** for `public.book_submissions` (see the two migrations that used to live
   under `supabase/migrations/`: initial table + permissive RLS policy, then a follow-up migration
   tightening the INSERT policy with field-length/format validation). This is now `db/schema.ts`'s
   `bookSubmissions` table, created via Netlify Database + Drizzle. The Zod validation in
   `netlify/functions/submit-book.ts` mirrors the same constraints that used to live in the
   Postgres RLS `WITH CHECK` clause (name length 1-80, description 20-2000 chars, email regex,
   word count 1-2,000,000, etc.) — validation moved from the database layer to the application
   layer, which is the normal pattern for Drizzle + Netlify Database (no RLS concept here).
3. **Object storage** for uploaded manuscript files (Supabase Storage bucket `book-submissions`,
   with a follow-up policy requiring UUID-prefixed filenames to prevent path collisions). Now
   handled by **Netlify Blobs** (`getStore("book-submissions")` in the same function), using the
   same `<uuid>-<safe-filename>` naming convention to avoid collisions.
4. The previous flow also created a 7-day Supabase signed URL and included it in the
   email/WhatsApp message sent to the site owner. That signed-URL step was dropped (Netlify Blobs
   doesn't have a direct equivalent without adding an authenticated retrieval function) — the
   confirmation message now just notes the file is stored and retrievable via an admin dashboard.
   If a downloadable link is wanted, add a small authenticated Netlify Function that streams the
   blob back (e.g. `/api/book-submissions/:filePath`), gated behind an admin secret.

`src/integrations/supabase/` (client, client.server, auth-attacher, auth-middleware, types) was
deleted along with `supabase/` (config.toml + migrations) and the `@supabase/supabase-js`
dependency. `src/start.ts` no longer registers a Supabase auth `functionMiddleware`.

## Database workflow reminders

- Schema changes go in `db/schema.ts`, then run `npx drizzle-kit generate` to produce a migration
  under `netlify/database/migrations/`. Never hand-edit an already-applied migration.
- Netlify applies migrations automatically at deploy time — don't run `drizzle-kit migrate/push`.
- Use `drizzle-orm@beta` / `drizzle-kit@beta` (pinned to the resolved beta version in
  `package.json`) — the Netlify Database adapter (`drizzle-orm/netlify-db`) only exists on that
  release line.

## Build/hosting notes

- Framework/build tooling (Vite, TanStack Start, the Netlify server preset selected in
  `vite.config.ts` via `@lovable.dev/vite-tanstack-config`) was left untouched — only the data
  layer changed.
- `netlify.toml` builds with `bun run build`, publishes `dist/client`, and now also declares
  `functions = "netlify/functions"` so `submit-book.ts` is picked up (TanStack Start's own Netlify
  preset still handles the SSR entry function separately).
- Binary assets (`src/assets/*.jpg|png`, `public/favicon.ico`) were fetched directly via `curl`
  against `raw.githubusercontent.com` (binary-safe, unlike the text-oriented fetch tool used for
  source files) and are present in the repo as recovered from the original project.

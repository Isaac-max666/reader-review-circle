# Readers Review Circle

Readers Review Circle is a book review and author-submission site: a literary society showcasing
curated book reviews and letting authors submit manuscripts for review.

Built with:

- **TanStack Start** (React 19 + TanStack Router) for SSR/routing
- **Vite** for the build
- **Tailwind CSS v4** + **shadcn/ui** (Radix primitives) for styling/components
- **Netlify Database** (managed Postgres via `@netlify/database` + Drizzle ORM) for storing book
  submissions
- **Netlify Blobs** for storing the uploaded manuscript files
- **Netlify Functions** for the submission API endpoint

This project originated from a Lovable-generated app that used Supabase for auth and storage. It
has been adapted to run as a Netlify site, replacing Supabase with Netlify Database + Netlify
Blobs. See `AGENTS.md` for details on that migration.

## Local development

```bash
npm install
npm run dev
```

The dev server runs via `vite dev`. A Netlify Database instance is automatically provisioned when
deployed on Netlify — no manual `DATABASE_URL` setup is required.

## Scripts

- `npm run dev` — start the Vite dev server
- `npm run build` — production build (`vite build`)
- `npm run lint` — run ESLint
- `npm run format` — run Prettier

## Database schema changes

This project uses Drizzle ORM with Netlify Database. Table definitions live in `db/schema.ts`.
After changing the schema, generate a migration with:

```bash
npx drizzle-kit generate
```

Migrations are written to `netlify/database/migrations/` and applied automatically by Netlify on
deploy. Never edit an already-applied migration file — roll forward with a new one instead.

## Key directories

- `src/routes/` — TanStack Router file-based routes (pages)
- `src/components/site/` — site-specific layout components (Header, Footer, Section)
- `src/components/ui/` — shadcn/ui component library
- `src/lib/site-data.ts` — static mock review data used by the review listing pages
- `db/schema.ts` — Drizzle table definitions
- `netlify/functions/submit-book.ts` — API endpoint backing the book-submission form
- `netlify/database/migrations/` — auto-generated SQL migrations for Netlify Database

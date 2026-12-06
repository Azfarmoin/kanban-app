# Fieldwork - Kanban

A Next.js (App Router) + React + TypeScript port of the Fieldwork sprint board: five renamable columns,
drag and drop, checklists and comments, late tracking, category view, members, undo and read-only sprint history.

The board is backed by **Supabase**: users sign in with email and password (Supabase Auth), and each
user's board is stored as a private row in Postgres, protected by row-level security.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Supabase setup

1. The project's public Supabase settings are already in `.env` (and `.env.local`), so the app starts
   connected. To point at a different project, copy `.env.example` to `.env.local` and set:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://uckhopmosqxbrvjahkuz.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
   ```

   The publishable/anon key is safe to expose in the browser; never put the `service_role` key here.

2. Log in and link the CLI to the hosted project:

   ```bash
   npx supabase login
   npx supabase link --project-ref uckhopmosqxbrvjahkuz
   ```

3. Apply the schema (creates `profiles` and `boards` plus RLS policies):

   ```bash
   npx supabase db push
   ```

   `db push` asks for the database password from your Supabase project settings.

4. In the Supabase dashboard under **Authentication → Providers → Email**, make sure email is enabled.
   For local development, set **Site URL** to `http://localhost:3000` and add it to the redirect URLs.
   If you are just testing, you can turn off **Confirm email** so new accounts can sign in immediately;
   otherwise a confirmation link is emailed before the first sign-in.

The database schema lives in `supabase/migrations/20261206000000_init_board.sql`.

5. (Optional) Seed the starter data for existing accounts:

   ```bash
   npm run db:seed
   ```

   This runs `supabase/seed_demo.sql`, which backfills profiles and gives every account without a board
   the starter board. It is safe to re-run. You can also paste the file into the Supabase SQL editor.

   The app also seeds a board automatically the first time an account signs in, so this step is only
   needed if you want the rows in the database before opening the app.

## How it works

- `lib/supabase/client.ts` - shared browser Supabase client (session persisted in `localStorage`).
- `lib/supabase/persistence.ts` - loads and upserts the signed-in user's board.
- `components/AuthProvider.tsx` - session state, sign in, sign up and sign out.
- `components/AuthScreen.tsx` - email/password sign-in and create-account UI.
- `components/Shell.tsx` - shows the auth screen or the board depending on the session.
- `components/App.tsx` - hydrates the board from Supabase and writes changes back (debounced).

Every board row is keyed by `auth.uid()` and guarded by RLS, so one user cannot read or write another
user's board.

## Checks

```bash
npm run typecheck  # tsc --noEmit
npm test           # unit tests, node:test (Node 22.18+ runs .ts directly)
npx playwright install chromium && npm run e2e
```

The Playwright flows need a real account because the board is behind auth. Set `E2E_EMAIL` and
`E2E_PASSWORD` to a dedicated test user whose board starts from the seeded cards; otherwise the suite is
skipped.

## Layout

- `app/` - layout, fonts (next/font), global stylesheet and design tokens, page
- `components/` - `Shell`, `AuthProvider`, `AuthScreen`, `App` (state and wiring), `Header`, `Board` (columns and cards), `Dialogs`, `ui`
- `hooks/` - `useDrag` (pointer drag), `useFlip` (layout animation), `useTheme`
- `lib/` - pure logic: `store` (reducer with undo), `board`, `track` (late tracking), `sprints`, `seed`, `dates`; Supabase client and persistence
- `types/` - shared types
- `tests/` - unit tests for `lib`, Playwright flows
- `supabase/` - CLI config, migration and seed

Keys: `N` new card, `T` theme, `V` group by, `L` late only, `[` and `]` sprints, `Ctrl/Cmd+Z` undo,
`Enter` open a focused card, `Delete` remove it, `Alt+Left/Right` move it.

Not yet ported from the single-file prototype: command palette, column popup, sort and priority filters,
workload view, Markdown export and the custom fading scrollbars.

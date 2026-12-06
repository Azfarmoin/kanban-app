# Fieldwork Kanban

A sprint board built with Next.js (App Router), React and TypeScript, backed by **Supabase**:

- Email/password authentication with Supabase Auth.
- One private board per user stored in Postgres (`jsonb`) and protected by row-level security.
- Five renamable columns, drag and drop, checklists, comments, late tracking, category view, members,
  undo and read-only sprint history.

## Repository layout

```
frontend/                         Next.js application
  app/                            App Router layout, page and global styles
  components/                     Shell, auth UI, board, dialogs
  lib/                            Board logic, Supabase client and persistence
  supabase/                       Supabase CLI config and SQL migration
```

## Quick start

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000
```

The public Supabase project configuration is in `frontend/.env` (the publishable key is safe for the
browser). To use a different project, override it in `frontend/.env.local`.

## Finish the Supabase setup

The app code is connected, but the database tables must be created once:

```bash
cd frontend
npx supabase login
npx supabase link --project-ref uckhopmosqxbrvjahkuz
npx supabase db push
```

Then, in the Supabase dashboard, set the Auth **Site URL** to `http://localhost:3000` (and add it to the
redirect URLs), enable the Email provider, and decide whether new accounts must confirm their email.

See [frontend/README.md](frontend/README.md) for the full details.

## Checks

```bash
cd frontend
npm run typecheck
npm test
npm run build
```

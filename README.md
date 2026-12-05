# NABA — Season VI Stats & Standings

A stats site for the **North American Basketball Association (NABA)**, a 2v2 basketball league with **10 teams and 20 players**. It tracks the schedule, scores, box scores, standings, player and team stats, stat leaders, and the playoff bracket, plus league news posts and videos.

---

## Features

- **Standings** by division, with wins, losses and points for/against
- **Schedule and results** with per-game box scores
- **Players and teams** with season stats and profile pages
- **Stat leaders** across the league
- **Playoff bracket** (best-of series, seeded from the regular season)
- **News posts and videos** managed from the admin area
- **Site settings** such as the league's social links
- **Admin area** at `/admin` for managing everything above

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 14 (App Router) + TypeScript |
| Styling | Tailwind CSS |
| Database | PostgreSQL via Prisma ORM (Neon in production) |
| Admin auth | `iron-session` encrypted cookie + Next.js middleware |
| File uploads | Vercel Blob |
| Hosting | Vercel |

---

## Project Structure

```
naba/
├── frontend/
│   ├── prisma/              Schema, migrations and seed data
│   ├── public/              Logos, manifest, robots.txt
│   └── src/
│       ├── app/             Pages and API routes
│       │   ├── admin/       Admin UI
│       │   └── api/         JSON API (admin routes live under api/admin)
│       ├── components/      UI components
│       ├── lib/             Prisma client, admin session, helpers
│       └── middleware.ts    Server-side admin lock
├── docker-compose.yml       Local PostgreSQL
└── package.json             Root convenience scripts
```

---

## Local Setup

### Prerequisites

- Node.js 18+
- Docker (for the local PostgreSQL database)

### 1. Install

```bash
npm run setup
```

This starts the local database container, installs the frontend dependencies and generates the Prisma client.

### 2. Configure the environment

Create `frontend/.env.local` and set the variables listed under [Environment Variables](#environment-variables). For the Docker database from `docker-compose.yml`, both database URLs point at `localhost:5433` with database, user and password `naba`.

### 3. Create the schema and (optionally) seed

```bash
npm run db:migrate
npm run db:seed
```

The seed script loads the 10 teams and 20 players. Note: its regular-season schedule step is currently out of date with the schema and needs updating before it can run to completion.

### 4. Run

```bash
npm run dev
```

Open <http://localhost:3000>. The admin area is at <http://localhost:3000/admin>.

---

## Admin Area and Server-Side Auth Lock

The admin area (`/admin`) is where teams, players, games, scores, per-player game stats, playoffs, posts, videos and site settings are managed.

The lock is enforced on the server, not just in the UI. `frontend/src/middleware.ts` runs on every `/api/*` request:

- `/api/admin/login` is the only unauthenticated API route. It checks the admin password and sets an encrypted `admin_session` cookie (12-hour lifetime, `httpOnly`, `sameSite=lax`, `secure` in production).
- Every `/api/admin/*` request, and every non-`GET`/`HEAD`/`OPTIONS` request to any other `/api/*` route (for example `POST`, `PUT`, `DELETE` on posts or uploads), must carry a valid admin session.
- Anything else gets `401 {"error":"Unauthorized"}`.
- Public read access (`GET`) to non-admin API routes stays open, which is what powers the public pages.

---

## Environment Variables

Names only — set the values in `frontend/.env.local` locally and in your Vercel project settings for deployment.

| Name | Purpose |
|------|---------|
| `DATABASE_URL` | PostgreSQL connection string used by the app (pooled connection on Neon) |
| `DIRECT_URL` | Direct PostgreSQL connection string used by Prisma migrations |
| `ADMIN_PASSWORD` | Password for signing in to `/admin` |
| `SESSION_SECRET` | Secret used to encrypt the admin session cookie (use a long random string) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob credential for image uploads (set automatically when a Blob store is connected to the Vercel project) |

---

## Deploying to Vercel

1. Create a PostgreSQL database (for example on Neon) and a Vercel Blob store.
2. Import the repository into Vercel and set the framework to **Next.js**.
3. Add the environment variables above to the project.
4. Deploy from `main`. The build command runs `prisma migrate deploy` before `next build`, so pending migrations are applied on each deploy.

---

## Useful Commands

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the dev server |
| `npm run build` | Generate the Prisma client and build the site |
| `npm run db:up` / `npm run db:down` | Start / stop the local database container |
| `npm run db:migrate` | Apply migrations in development |
| `npm run db:seed` | Seed teams and players |

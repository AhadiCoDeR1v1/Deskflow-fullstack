# DeskFlow — full-stack support-ticket SaaS (AWT Lab Assignment 4)

Monorepo with the **Next.js 15 web frontend** (`frontend/`) and the **Express 5 API** from Assignment 3 (`backend/`).

| | |
|---|---|
| Frontend | Next.js 15 App Router · React 19 · TypeScript · Tailwind CSS 4 · TanStack Query 5 · zod · Socket.IO client |
| Backend | Node.js 22 · Express 5 · MongoDB/Mongoose · Socket.IO 4.8 · Redis 7 · Kafka 3.9 (Redis and Kafka optional) |
| Tests | Jest + React Testing Library · Playwright · Postman/Newman |
| CI/CD | GitHub Actions (`.github/workflows/ci.yml`) · Vercel (frontend) · Render or Docker Compose (backend) |

**Live demo:** Vercel URL and backend URL are listed in the report and in the repository description.
Demo accounts (after seeding): company `acme` or `globex`, users `admin@`, `agent1@`, `customer1@` (e.g. `customer1@acme.test`), password `DemoPass123!`.

## Start everything (Docker, 5 commands)

```bash
git clone https://github.com/AhadiCoDeR1v1/Deskflow-fullstack.git
cd Deskflow-fullstack
cp .env.example .env        # then put a long random value in JWT_ACCESS_SECRET
docker compose up --build -d
docker compose exec api npm run seed
```

Open http://localhost:3000 (web) — the API is on http://localhost:4000.

## Run without Docker

```bash
cd backend  && cp .env.example .env && npm ci && npm run seed && npm start   # needs MongoDB; set REDIS_URL/KAFKA_BROKERS=disabled if you have none
cd frontend && cp .env.example .env.local && npm ci && npm run build && npm start
```

## Tests

```bash
cd frontend && npm test                      # Jest + React Testing Library (9 tests)
cd frontend && PW_CHANNEL=msedge npm run test:e2e   # Playwright (app + API running; omit PW_CHANNEL to use bundled Chromium)
npx newman run postman/DeskFlow-Lab4.postman_collection.json -e postman/local.postman_environment.json
```

## Deployment

* **Frontend → Vercel.** Root directory `frontend`. Environment variables: `API_URL` (backend URL, server-side) and `NEXT_PUBLIC_SOCKET_URL` (same URL, used by the browser for live updates).
* **Backend → Render** (Docker, root directory `backend`) with MongoDB Atlas. Environment variables as in `backend/.env.example`; set `CLIENT_ORIGIN` to the Vercel URL, `TRUST_PROXY=true`, and `REDIS_URL=disabled` / `KAFKA_BROKERS=disabled` when those services are not available.
* No secrets are committed: every app has a `.env.example`, and real values live in `.env` files (git-ignored) or in the hosting dashboards.

## Rendering strategy (matches `npm run build`)

| Route | Strategy | Build symbol | Why |
|---|---|---|---|
| `/` | SSG | ○ | Marketing content is the same for everyone, so it is prerendered once at build time. |
| `/pricing` | ISR, 120 s | ○ (Revalidate 2m) | Plans come from `GET /api/v1/plans` and change rarely; regenerating in the background keeps the page static and fresh. |
| `/login`, `/register`, `/403` | Static shell + client form | ○ | The page is static; only the form is a client component with zod validation. |
| `/dashboard` | SSR | ƒ | Counts and recent tickets depend on the signed-in user's cookie and must be current on every request. |
| `/tickets` | SSR shell + client fetching (TanStack Query) | ƒ | The server checks the session; filters, search and pagination then fetch on the client without page loads. |
| `/tickets/[id]` | SSR + client cache | ƒ | Ticket data is per user; `notFound()` handles missing or foreign tickets, `loading.tsx` and `error.tsx` cover loading and errors. |
| `/admin/users` | SSR | ƒ | Admin-only data; the server checks the role and non-admins get the 403 page. |

## How authentication works

1. The login/register **Server Action** calls the API, then stores the access token (15 min) and the rotating refresh token (30 days) in **httpOnly, SameSite=Lax, Secure (in production)** cookies on the frontend's domain. Nothing is put in `localStorage`.
2. **Middleware** redirects anonymous users to `/login`, refreshes an expired access token with the refresh token, and rewrites non-admins on `/admin/*` to `/403` (HTTP 403).
3. Every protected page also calls `getSession()` on the server, which makes the API verify the JWT — hiding links is never the only check.
4. The browser never talks to the API with a token directly: TanStack Query calls the same-origin proxy `/api/bff/*`, which adds the token from the cookie (and refreshes on 401).
5. For live updates, `/api/socket-token` hands the short-lived access token to the Socket.IO client, which keeps it in memory only.

## Tenant separation

The tenant id is taken only from the verified JWT. In the API a Mongoose plugin adds `{ tenantId }` to every query and aggregate, Socket.IO rooms are per tenant (`tenant:<id>:staff`, `user:<id>`), and a cross-tenant id returns 404. The frontend never sends a tenant id.

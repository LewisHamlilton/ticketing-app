# CineView 3D

CineView 3D is a browser-based movie and event ticketing platform in development. Its planned differentiator is an interactive 3D auditorium that lets customers explore seating, compare sightlines, and preview seats before booking.

> **Project status:** Phase 5.1 verification is in progress. Live TMDB metadata and Clerk development configuration are available locally. Automated signed-out Clerk checks pass; signed-in user flows still require a dedicated test account and browser sign-in. Seat selection, 3D preview, booking, and payments remain for later approved phases.

## Product goals

- Browse movies and events, venues, showtimes, formats, and ticket options.
- Compare seats using synchronized 2D and 3D maps, including a view from the selected seat.
- Hold seats safely during checkout and release them when a hold expires or a payment fails.
- Make booking understandable and accessible across desktop, tablet, and mobile browsers.
- Provide a useful seeded demo experience when external credentials are not configured.

## Proposed technology

Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Motion, Three.js with React Three Fiber and Drei, PostgreSQL with Prisma, Redis with Socket.IO, Clerk, Zustand, Zod, Razorpay test mode, TMDB, Vitest, Playwright, and Docker for local infrastructure.

Clerk is CineView's permanent and exclusive identity provider. All current and future roadmap phases follow the mandatory rules in [AGENTS.md](AGENTS.md); Auth.js and NextAuth must not be installed or reintroduced.

The foundation uses **npm** and its `package-lock.json`, Next.js 16.5.2, React 19.3.1, Tailwind CSS 4.3.3, TypeScript 5, ESLint 10, and shadcn/ui 4.24.1. The database layer uses Prisma ORM 7.10.1, its PostgreSQL driver adapter, and PostgreSQL 16. Authentication uses `@clerk/nextjs` 7.15.1 and `@clerk/testing` 2.3.20. Node.js 24.10 or newer within major 24 is specified in `.nvmrc` and `package.json`. `eslint-config-next` currently emits npm peer-range warnings for its bundled React/a11y/import plugins with ESLint 10; the configured lint command passes on this toolchain. Recheck those peer ranges when upgrading. Keep versions aligned through the npm lockfile. Do not add credentials to source control.

## Planned documentation

- [Architecture](docs/ARCHITECTURE.md): system boundaries, request flows, and security model.
- [Roadmap](docs/ROADMAP.md): phased delivery, gates, risks, and acceptance criteria.
- [Progress](docs/PROGRESS.md): current implementation status and approval gate.
- [Database architecture](docs/DATABASE.md): implemented entities, constraints, migrations, and seed behavior.
- [3D engine proposal](docs/3D_ENGINE.md): auditorium data model, interactions, accessibility, and rendering strategy.
- [Decisions](docs/DECISIONS.md): architecture decisions and open choices.
- [Authentication](docs/AUTHENTICATION.md): Clerk setup, identity sync, authorization, webhooks, and operator procedures.

## Setup

### Requirements

- macOS with Node.js 24.10+ (Node 24) and npm 11.
- Docker Desktop or another Docker Compose v2 runtime to start PostgreSQL and Redis.

### Local development

```sh
cp .env.example .env
# Set POSTGRES_PASSWORD and DATABASE_URL to use the same local password.
# Create .env.local with fresh Clerk development keys (see docs/AUTHENTICATION.md).
npm ci
docker compose up -d
npm run db:setup
npm run dev
```

Open `http://localhost:3000`. Homepage, movie search/filters/details, cinema listings, date-specific local showtimes, formats and ticket ranges read PostgreSQL. TMDB is an optional server-side source for movie metadata. Set `TMDB_API_KEY` in ignored `.env.local` to a TMDB API Read Access Token; the v3 API key is not needed. Without a token or when the provider is unavailable, local catalog data remains available. Provider requests use a 7-second timeout and Next.js 30-minute revalidation. Original demo artwork is checked in under `public/images/movies`. `npm run db:setup` applies migrations, generates Prisma Client, seeds local data and verifies records. CineView's `Showtime` rows are the only source for cinema schedule, local prices, and bookable showtime links; TMDB data is never treated as cinema inventory. The showtime route currently presents a booking preview only: seat selection, holds, checkout, and ticket issuance are in later phases. Use `/about` for TMDB attribution. TMDB API access is non-commercial by default; obtain appropriate licensing before commercial use. CineView is not endorsed by TMDB. Sports and plays show explicit empty states where no records exist. Authentication uses Clerk and protected actions fail closed without credentials. Redis is provisioned for a later realtime phase.

### Quality commands

```sh
npm run lint
npm run typecheck
npm test
npm run test:db
npm run test:e2e:catalog
npm run format:check
npm run build
```

`npm run test:db` and `npm run test:e2e:catalog` require the local database and seeded records. Playwright browser binaries may require `npx playwright install chromium`. `npm run test:e2e` additionally requires Clerk test credentials and a dedicated development account for signed-in flow verification. `npm run admin:grant` requires `CLERK_USER_ID` for an already synchronized account and must be run by an operator. The health endpoint is `GET /api/health`; it reports application liveness and does not probe database readiness. `.env.example` contains placeholders only. Never commit `.env`, `.env.local`, TMDB, Clerk, or payment secrets. Rotate secrets exposed in shared chat or tickets before adding fresh values to `.env.local`.

## Development workflow

Read [AGENTS.md](AGENTS.md) before making changes. Work one approved phase at a time. Phase acceptance criteria and quality checks are in [docs/ROADMAP.md](docs/ROADMAP.md). Do not begin implementation until the user approves the plan.

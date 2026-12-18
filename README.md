# CineView 3D

CineView 3D is a browser-based movie and event ticketing platform in development. Its planned differentiator is an interactive 3D auditorium that lets customers explore seating, compare sightlines, and preview seats before booking.

> **Project status:** Phase 15 adds event discovery and demo general-admission reservations, global search, support cases, in-app notifications, demo vouchers, and preference/favourite-based movie recommendations. GA event reservation and voucher issuance are no-charge development demos; paid voucher purchase/redemption, external support, and push/email notifications are not connected.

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

In a second terminal, start the dedicated realtime server:

```sh
npm run realtime
```

The realtime server loads ignored `.env.local` and `.env` configuration, verifies Clerk session tokens, and requires the internal PostgreSQL user to be active. Keep PostgreSQL and Redis running with Docker Compose. Seat holds default to five minutes (`SEAT_HOLD_TTL_SECONDS`); the browser connects to `NEXT_PUBLIC_REALTIME_URL`.

Open `http://localhost:3000`. The homepage requests regional now-playing, upcoming, and popular movie metadata from TMDB on the server (Singapore first, then India if Singapore returns no now-playing titles). When TMDB is not configured or unavailable, it falls back to the seeded/local catalog and labels demo entries. A TMDB movie title is not proof that a nearby cinema is screening it: only CineView's PostgreSQL showtimes, prices, and seat inventory can be booked, and cards without a local schedule say so. Movie search/filters/details, cinema listings, date-specific local showtimes, event listings and ticket ranges use the documented database/provider boundaries. Event venues may use their own auditorium layouts for assigned seating, while general admission uses independent `EventOccurrence` capacity and does not force cinema geometry. General admission reservations and `/gift-vouchers` are explicitly no-charge demos. `/search` searches local movies, cinemas and events; support cases and notifications are authenticated and database-backed. Personalized movie ranking uses signed-in preferences and favourites. Configure `BOOKING_CANCEL_CUTOFF_MINUTES` (default 120) for the cinema booking cancellation window. Paid voucher purchase/redemption, external support integrations, and push/email notifications are unavailable. Use `/about` for TMDB attribution; obtain licensing before commercial use. CineView is not endorsed by TMDB.

The supplied dated cinema listing at `data/datasets/cinema-showtimes-2026-12-18.json` can be imported with `npm run db:import:showtimes`. Import is idempotent. These rows are read-only external references; they do not create auditorium layouts, ticket prices, seat availability, or CineView bookings. Expired times are hidden. Unmatched movies remain title-only unless a unique TMDB match can be verified from title, original language, and release year; the supplied dataset omits release years for its 11 movies without IDs, so those are deliberately left unlinked. Original source URLs are retained. The Singapore URLs contain October date parameters while the dataset says December 18; verify those source pages before relying on those records.

### Quality commands

```sh
npm run lint
npm run typecheck
npm test
npm run test:db
npm run test:concurrency
npm run test:e2e:catalog
npm run format:check
npm run build
```

`npm run test:db` and `npm run test:e2e:catalog` require the local database and seeded records. Playwright browser binaries may require `npx playwright install chromium`. `npm run test:e2e` additionally requires Clerk test credentials and a dedicated development account for signed-in flow verification. `npm run admin:grant` requires `CLERK_USER_ID` for an already synchronized account and must be run by an operator. The health endpoint is `GET /api/health`; it reports application liveness and does not probe database readiness. `.env.example` contains placeholders only. Never commit `.env`, `.env.local`, TMDB, Clerk, or payment secrets. Rotate secrets exposed in shared chat or tickets before adding fresh values to `.env.local`.

## Development workflow

Read [AGENTS.md](AGENTS.md) before making changes. Work one approved phase at a time. Phase acceptance criteria and quality checks are in [docs/ROADMAP.md](docs/ROADMAP.md). Do not begin implementation until the user approves the plan.

## Tickets and account dashboard

Verified payment finalization issues one ticket per seat. Ticket pages at `/tickets/[ticketId]` provide print and private PDF downloads; `/bookings` contains upcoming and previous bookings, refund status, and links to favourites and account preferences. Generate a random server-only `TICKET_QR_SECRET` once and keep it stable so previously saved QR codes remain valid. Set `BOOKING_CANCEL_CUTOFF_MINUTES` (default `120`) for the full-refund cancellation window. Optional confirmation email delivery uses `RESEND_API_KEY` and `RESEND_FROM`; without them the outbox remains visibly pending. Admission validation is an admin-only `POST /api/admin/tickets/validate` endpoint; each ticket admits once. See [docs/TICKETS.md](docs/TICKETS.md) for setup and policy details.

## Phase 14 operations

After applying migrations and regenerating Prisma Client, restart Next.js. Sign in with a synchronized Clerk development account. An operator can grant the local role using `CLERK_USER_ID=user_example npm run admin:grant`. Open [Operations](http://localhost:3000/admin) and follow the [studio guide](docs/STUDIO.md).

## Phase 15 platform modules

Explore concerts, comedy, sports, theatre, and workshops from the header and `/events`; global search at `/search` covers movies, cinemas, and events. Event venues can own auditoriums/layout versions in Operations → Builder. Admins can grant organizer access by venue under Operations → Organizers; assigned organizers use `/organizer/studio`. Admins triage customer cases under Operations → Support. Active coupon promotions appear under `/offers`. Authenticated pages include `/support`, `/notifications`, and `/gift-vouchers`; voucher issuance is demo-only and does not charge or redeem a payment. See [Phase 15 progress](docs/PROGRESS.md) for verification and limitations.

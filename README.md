# CineView 3D

CineView 3D is a browser-based movie and event ticketing platform in development. Its planned differentiator is an interactive 3D auditorium that lets customers explore seating, compare sightlines, and preview seats before booking.

> **Project status:** Phase 1 foundation scaffold. Movie discovery, authentication, seat selection, 3D preview, booking, and payments are not implemented. Routes for later phases are explicitly labeled as planned.

## Product goals

- Browse movies and events, venues, showtimes, formats, and ticket options.
- Compare seats using synchronized 2D and 3D maps, including a view from the selected seat.
- Hold seats safely during checkout and release them when a hold expires or a payment fails.
- Make booking understandable and accessible across desktop, tablet, and mobile browsers.
- Provide a useful seeded demo experience when external credentials are not configured.

## Proposed technology

Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Motion, Three.js with React Three Fiber and Drei, PostgreSQL with Prisma, Redis with Socket.IO, Auth.js, Zustand, Zod, Razorpay test mode, TMDB, Vitest, Playwright, and Docker for local infrastructure.

The foundation currently uses **npm** and its `package-lock.json`, Next.js 16.5.2, React 19.3.1, Tailwind CSS 4.3.3, TypeScript 5, ESLint 10, and shadcn/ui 4.24.1. Node.js 24.10 or newer within major 24 is specified in `.nvmrc` and `package.json`. `eslint-config-next` currently emits npm peer-range warnings for its bundled React/a11y/import plugins with ESLint 10; the configured lint command passes on this toolchain. Recheck those peer ranges when upgrading. Keep versions aligned through the npm lockfile and verify compatibility when adding later-phase packages. Do not add credentials to source control.

## Planned documentation

- [Architecture](docs/ARCHITECTURE.md): system boundaries, request flows, and security model.
- [Roadmap](docs/ROADMAP.md): phased delivery, gates, risks, and acceptance criteria.
- [Progress](docs/PROGRESS.md): current implementation status and approval gate.
- [Database proposal](docs/DATABASE.md): proposed entities, constraints, and booking transaction model.
- [3D engine proposal](docs/3D_ENGINE.md): auditorium data model, interactions, accessibility, and rendering strategy.
- [Decisions](docs/DECISIONS.md): initial architecture decisions and open choices.

## Setup

### Requirements

- macOS with Node.js 24.10+ (Node 24) and npm 11.
- Docker Desktop or another Docker Compose v2 runtime to start PostgreSQL and Redis.

### Local development

```sh
cp .env.example .env
# Edit POSTGRES_PASSWORD and DATABASE_URL in .env to use the same local password.
npm ci
docker compose up -d
npm run dev
```

Open `http://localhost:3000`. The landing page and process health check work without external credentials. The catalog, authentication, booking, and auditorium routes are placeholders and identify their planned phase. PostgreSQL and Redis are provisioned for later phases but are not connected to the application yet.

### Quality commands

```sh
npm run lint
npm run typecheck
npm test
npm run format:check
npm run build
```

The health endpoint is `GET /api/health`; it reports application liveness and marks dependencies as not configured. `.env.example` contains placeholders only. Never commit `.env` or real provider secrets.

## Development workflow

Read [AGENTS.md](AGENTS.md) before making changes. Work one approved phase at a time. Phase acceptance criteria and quality checks are in [docs/ROADMAP.md](docs/ROADMAP.md). Do not begin implementation until the user approves the plan.

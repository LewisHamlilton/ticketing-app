# Development Roadmap

This plan is gated: complete one phase, review its concrete result, and obtain user approval before starting the next phase. Do not implement the application before approval of the plan.

## Phase 0 — Planning and approval

**Complete.** Project rules, proposed architecture, database and 3D design, milestones, risks, and acceptance criteria were drafted and approved.

**Acceptance criteria:** requested planning files exist; current status is explicit; no app behavior is represented as implemented; user reviews and approves the plan.

**Review:** Approved by the user before Phase 1 began.

## Phase 1 — Foundation and visual system

**Complete.** Created the Next.js App Router project, npm dependency set and lockfile, Tailwind/shadcn foundation, shared layout, responsive landing page, lint/typecheck/test/build scripts, `.env.example`, Docker Compose for local PostgreSQL and Redis, health/error states, and documented setup. No catalog demo data was needed in this foundation phase; future product routes are labeled as planned.

**Acceptance criteria:** clean local setup follows README; app starts without external credentials; health/empty/error/loading states are usable; lint, type checking, tests, and production build pass; no secrets are present.

**Verification:** `npm ci`, lint, type checking, Vitest, Prettier check, production build, and local HTTP checks passed. Docker runtime could not be exercised because Docker is not installed on the inspected Mac.

## Phase 2 — Catalog and discovery

Implement movie/event, venue, auditorium, format, and showtime browsing using seeded data first; add a TMDB adapter behind a typed boundary; deliver responsive browse, detail, and showtime selection pages.

**Acceptance criteria:** seeded mode works without TMDB credentials; provider failure is visible and recoverable; schemas validate inputs; core pages work at desktop, tablet, and mobile widths; unit and browser checks cover discovery.

## Phase 3 — Seat inventory and accessible 2D booking

Define relational inventory, database constraints, seat-map configuration, server-authoritative seat availability and transactional holds. Build accessible 2D seat selection and keep state ready for a second renderer.

**Acceptance criteria:** concurrent requests cannot both hold the same seat; expiry and release behavior is deterministic; UI exposes status and errors accessibly; backend state wins after refresh/reconnect; tests cover conflicts and expiry.

## Phase 4 — 3D auditorium viewer

Add typed auditorium geometry and format presets; 3D selection synchronized with 2D; orbit, zoom, pan, seat preview, first-person view, and geometry-based recommendations; add performance budgets and fallback behavior.

**Acceptance criteria:** interactions select the same seats in 2D and 3D; layouts support configured geometry and screen variants; keyboard/screen-reader booking remains possible in 2D; viewer degrades gracefully without WebGL; representative ordinary devices meet agreed frame-time and load budgets.

## Phase 5 — Payments and booking lifecycle

Add Razorpay test-mode order creation, server-side verification, webhook handling, idempotent confirmation, booking history/confirmation, and expired/failed payment recovery.

**Acceptance criteria:** no client-only payment state confirms a booking; duplicate or out-of-order callbacks do not duplicate effects; amount and booking association are verified; test-mode end-to-end path is documented and tested.

## Phase 6 — Realtime, hardening, and release readiness

Add Redis/Socket.IO availability updates with authoritative reconciliation; strengthen rate limits, monitoring, accessibility, performance, backup/recovery, and operational runbooks.

**Acceptance criteria:** stale/reconnected clients reconcile from server state; realtime outages do not corrupt inventory; critical flows pass agreed Playwright and accessibility checks; lint, typecheck, tests, and production build pass; release and rollback procedures are documented.

## Proposed dependency groups

Use the user-specified stack: Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Motion, Three.js, React Three Fiber, Drei, PostgreSQL, Prisma, Redis, Socket.IO, Auth.js, Zustand, Zod, Razorpay, TMDB, Vitest, Playwright, and Docker. Select package versions at Phase 1 from stable releases that explicitly support one another; verify the React/Next.js, Three.js/R3F/Drei, Prisma/database, and Auth.js/Next.js compatibility combinations before locking. Avoid prereleases unless separately approved and justified. Keep provider SDKs behind adapters so versions and APIs can change without spreading through domain code.

## Main risks and mitigations

| Risk                                                    | Mitigation                                                                                                        |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Seat double booking under concurrent requests           | Database constraints and transactional holds; Redis is not the inventory authority. Test contention.              |
| Payment callback duplication, delay, or spoofing        | Server-side signature/webhook verification, idempotent state transitions, amount/order checks, and audit trail.   |
| 3D performance or WebGL limitations on ordinary devices | Lazy-load viewer, limit draw calls and geometry, support reduced detail, measure real devices, keep full 2D path. |
| Divergence between 2D and 3D seat states                | One shared typed selection store, same seat IDs, renderer-independent domain model, synchronization tests.        |
| Misleading or unavailable movie data                    | Seeded demo mode, clear mode indicator, provider adapter, explicit loading/error states.                          |
| Unclear seat geometry or misleading sightline preview   | Calibrated auditorium data, documented coordinate conventions, validation scenes, explain recommendation factors. |
| Scope expansion before booking integrity is established | Phase gates; approve each phase only after acceptance review.                                                     |
| Secrets or personal/payment data exposed                | Server-only secrets, minimal logs, environment examples without values, security review in hardening phase.       |

## Quality gates

Run lint, type checking, tests, and production builds at the gates defined by each approved phase, with all four required for release readiness. Add focused tests as part of implementation; do not claim unexecuted checks passed. Keep accessibility, responsive layout, and backend-authoritative inventory criteria in every relevant phase review.

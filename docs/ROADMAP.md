# Development Roadmap

This plan is gated: complete one approved phase, review its result, and obtain user approval before starting another. Clerk is the permanent identity provider. The mandatory rules in [AGENTS.md](../AGENTS.md) supersede any historical authentication instructions.

## Phase 0 — Planning and approval

**Complete.** Architecture, phase gates, risks, and acceptance criteria were drafted and approved.

## Phase 1 — Foundation and visual system

**Complete.** Next.js App Router, TypeScript, Tailwind/shadcn, npm lockfile, lint/type/test/build scripts, Docker Compose, environment template, health/error states, landing page, and setup docs.

## Phase 2 — Database architecture

**Complete.** PostgreSQL/Prisma relational schema, versioned auditorium geometry, showtime-specific seat inventory, transaction constraints, migrations, deterministic seed, and DB verification.

## Phase 3 — Frontend design system and discovery homepage

**Complete.** Original responsive CineView design system, seeded homepage, discovery sections, city selection, navigation, event catalog, and movie quick view.

## Phase 4 — Authentication and user management

**Complete.** Clerk sign-in/sign-up/profile, Clerk-to-PostgreSQL user synchronization, signed webhooks, database-owned roles, ownership helpers, and protected account surfaces. Legacy Auth.js-compatible schema remnants are unused and retained as a data-preservation measure.

## Phase 5 — Movies, cinemas, and showtimes

**Implemented and verified.** Added a server-side TMDB adapter for movie metadata with a seeded/local fallback; movie search and catalog filters; movie detail with metadata, artwork, credits, trailer, and review surfaces; cinema listings, facilities, dates, supported projection formats, prices, and local showtimes; and navigation to a clearly labeled booking preview. PostgreSQL is the only source for CineView showtime and inventory data. TMDB is never treated as cinema inventory. Clerk authentication is required server side for favourite and review mutations.

**Acceptance criteria:** no provider secret reaches the browser; missing or unavailable TMDB uses local seeded data with a visible status; date ranges honor each cinema's IANA timezone; city, genre, language, format, availability, and search filters work; movie and cinema details link correctly; local showtimes link to an accurate local booking preview; metadata and local review ratings remain distinct; favourites/reviews require a Clerk-linked internal user; all category routes and controls are responsive and labeled; TMDB attribution is present; quality and browser checks are recorded.

## Phase 6 — Seat inventory and accessible 2D booking

Implement server-authoritative availability, concurrent multi-seat holds, expiry, release, and the accessible 2D seat map using the Phase 2 inventory schema. Require verified Clerk authentication and resolve the internal user before acquiring holds or confirming a booking. Do not use legacy `Session` or `SeatHold.sessionToken` fields.

**Acceptance criteria:** concurrent requests cannot hold the same seat; expiry and release are deterministic; UI exposes status/errors accessibly; backend state wins after refresh/reconnect; conflict and expiry tests pass.

## Phase 7 — 3D auditorium viewer

Add typed auditorium geometry and format presets; synchronize selection with the 2D map; add orbit, zoom, pan, selected-seat preview, first-person view, geometry-based recommendations, and reduced-capability rendering fallbacks.

**Acceptance criteria:** 2D and 3D share selected seat identities; flat/curved/panoramic screens and configurable layouts render; keyboard and screen-reader users can complete the 2D path; no-WebGL fallback works; performance budgets are measured on ordinary devices.

## Phase 8 — Payments and booking lifecycle

Add Razorpay test-mode order creation, server verification, independent payment webhooks, idempotent confirmation, booking history/tickets, and failed/expired recovery. Customer checkout and booking access require Clerk authentication.

**Acceptance criteria:** browser-only payment success cannot confirm a booking; duplicate/out-of-order callbacks are safe; amount/order mapping is checked; test-mode lifecycle is documented and covered.

## Phase 9 — Realtime, hardening, and release readiness

Add Redis/Socket.IO availability broadcasts with authoritative reconciliation; verify Clerk session tokens for Socket.IO handshakes and derive identity only from verified claims. Strengthen rate limits, observability, accessibility, performance, backups, and operational runbooks.

**Acceptance criteria:** reconnects reconcile against persisted state; realtime outages do not corrupt inventory; critical flows pass agreed browser/accessibility checks; quality gates and rollback procedures pass.

## Main risks and mitigations

| Risk                                     | Mitigation                                                                                                           |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| TMDB outage or policy change             | Server adapter, cache, visible seeded fallback, provider attribution, and licensing review before commercial launch. |
| Mistaking metadata for inventory         | Store and query CineView showtimes separately; only local showtime records expose booking links.                     |
| Cinema date/timezone errors              | Use each cinema's IANA timezone and test boundary/DST behavior.                                                      |
| Seat double booking                      | Database constraints and transactional holds; Redis is not inventory authority.                                      |
| Payment callback duplication or spoofing | Independent signature verification, idempotent transitions, amount/order checks, and audit trail.                    |
| 3D performance/WebGL limits              | Lazy loading, reduced geometry, device measurements, and a complete 2D path.                                         |
| Identity or role escalation              | Clerk ID mapping, verified provisioning, no email-based linking, server-only roles, and signed webhook processing.   |
| Secret or personal/payment data exposure | Server-only secrets, minimal logs, placeholders in templates, and security review.                                   |

## Quality gates

Run lint, type checking, tests, and production builds at the gate for each approved phase. Run DB integration checks only against a configured local/test database. Do not claim checks that were not executed. Keep accessibility, responsive behavior, and backend-authoritative inventory in every relevant review.

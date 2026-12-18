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

## Phase 6 — Interactive 2D seat selection and availability validation

Build the seat map from the published Phase 2 auditorium layout and showtime-specific inventory. Use a showtime-scoped Zustand vanilla store for the selected seat IDs so the future 3D view can consume the same state. Recheck selected seat IDs and prices against PostgreSQL. Selection remains client state; rechecking is read-only and does not promise a hold or booking. Do not use legacy `Session` or `SeatHold.sessionToken` fields.

**Acceptance criteria:** screen, rows, seats, aisles, categories, prices, accessibility features and availability come from the database; selection/deselection and ticket quantity work; booked, held, blocked and disabled seats cannot be selected; invalid IDs are rejected server-side; mobile pan and zoom work; 2D/3D tabs preserve shared selected IDs and label 3D as planned; no seat hold is implied. An authenticated, atomic hold workflow must be implemented before a real booking can be promised.

## Phase 7 — 3D auditorium viewer

Add typed auditorium geometry and format presets; synchronize selection with the 2D map; add orbit, zoom, pan, selected-seat preview, first-person view, geometry-based recommendations, and reduced-capability rendering fallbacks.

**Acceptance criteria:** 2D and 3D share selected seat identities; flat/curved/panoramic screens and configurable layouts render; keyboard and screen-reader users can complete the 2D path; no-WebGL fallback works; performance budgets are measured on ordinary devices.

## Phase 8 — Configurable cinema format presets

Ship ten illustrative cinema layouts using the existing auditorium and shared seat selection store. Keep geometry and projection technology metadata separate. Provide a development gallery with flat, curved, and side projection screens, motion groups, recliners, and accessible spaces.

**Acceptance criteria:** every layout passes coordinate and seat overlap validation, every demo seat can be selected, and the gallery supports both 3D preview and 2D selection.

## Phase 9 — First-person seat preview

Calculate the seated camera from each seat transform and screen centre. Support limited mouse and touch movement, adjustable field of view, previous and next seats, side-by-side comparison, and fullscreen. Display price, distance, and viewing angles with a simulation label. Preview controls must preserve booking selection.

## Phase 10 — Smart seat recommendations — implementation complete

Added explainable geometry scores, format-sensitive recommendation profiles, heatmaps, contiguous group selection, and accessible-seat rules. Recommendations do not replace customer selections without confirmation.

## Phase 11 — Realtime booking infrastructure — implementation complete

Added Redis TTL cache keys and Pub/Sub invalidation, plus a dedicated Socket.IO server that verifies Clerk session tokens and active local users. PostgreSQL is authoritative for seat holds, expiry, ownership, and pending-payment booking preparation. Automated PostgreSQL contention and idempotency checks pass.

**Acceptance criteria:** automated concurrency, idempotency, migration, seed, lint/type/test/build checks pass. A live two-browser authenticated session remains for manual verification because a dedicated Clerk test login is required.

## Phase 12 — Checkout and payment system — implementation complete

Added the authenticated six-step checkout with held-seat confirmation, cinema concessions, coupon application, integer minor-unit price breakdown, expiring hold countdown, and booking confirmation. PostgreSQL prices and rules are authoritative. Razorpay test-mode order creation, server HMAC/provider verification, independent signed webhooks, idempotent finalization, failed-payment retry, and late capture refund reconciliation are implemented. When credentials are absent, a clearly labelled no-charge demo adapter is available; partial Razorpay configuration fails closed. Raw card data is never collected or stored.

**Acceptance criteria:** success, failure, duplicate callback, coupon/food pricing, and late capture are covered by unit and PostgreSQL integration checks; amounts are verified against server state; admin refund retry is role-protected. Live Razorpay dashboard/webhook delivery remains an operator verification because no live test credentials/account session were used in automated tests.

## Phase 13 — Tickets and user dashboard — implementation complete

Verified payment finalization creates per-seat digital tickets with signed, non-guessable QR tokens; owner-scoped ticket pages provide print and on-demand PDF output. Added upcoming and previous booking history, cancellation within the configured full-refund cutoff, refund status, existing favourites, and database-backed user preferences. Transactional email confirmation uses a deduplicated Resend outbox and reports pending/failed delivery. Admin-only QR validation records one admission and rejects duplicate scans. See [TICKETS.md](TICKETS.md) for setup and policy details.

**Acceptance criteria:** payment-backed ticket issuance, ticket ownership, PDF generation, QR tampering, admin validation and duplicate admission have automated coverage. Live Clerk sign-in and Resend delivery require configured provider accounts; production use requires a stable `TICKET_QR_SECRET` and an operator admission workflow.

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

## Phase 14 — Admin dashboard and auditorium builder

Implemented the role-protected portal and [layout studio](STUDIO.md). The authenticated Chromium walkthrough reached confirmed demo tickets. Existing inventory remains pinned to its published version.

## Phase 15 — Additional platform features

**Implemented scope:** Added event category routes for concerts, comedy, sports, theatre/plays, and workshops; global search across local movies/cinemas/events; event detail and assigned-seat showtime links; independent GA occurrence capacity and transactional demo reservations; admin support-case triage; authenticated customer support cases/replies; in-app notifications; active offer listing; hashed-code demo voucher issue; and user-specific recommendations based on saved genre preferences and favourites. Event venue auditoriums can use the shared Builder and layout version model without requiring GA events to use cinema geometry.

**Acceptance and boundaries:** Public discovery/search and GA capacity concurrency have automated coverage. Customer support, favourites, and notifications require Clerk sessions. Admins grant a Clerk-linked account organizer access for a specific venue; that account edits only its event venue layouts in `/organizer/studio`. GA reservations and voucher issuance are no-charge demos. Email/push, paid vouchers/redemption, and external customer-service tooling are not implemented. `BOOKING_CANCEL_CUTOFF_MINUTES` controls cancellation eligibility for demo event reservations and existing cinema booking cancellation. Stop after Phase 15 and wait for explicit approval before Phase 16.

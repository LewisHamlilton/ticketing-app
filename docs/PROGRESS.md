# Progress

## Current status

**Current phase 15 is implemented and verified.** See the Phase 15 report below. The Phase 14 studio walkthrough remains recorded here: Chromium with a dedicated Clerk admin created a hall, saved a draft, published version 2, scheduled a show and confirmed two demo tickets through customer checkout. Earlier runs left unscheduled test halls. The walkthrough used the 2D plan; live 3D interaction was not browser-tested in that phase.

All 77 unit tests and 14 database tests passed, including geometry and version isolation. Lint, formatting, types, build and Prisma validation passed. Seven migrations applied. PostgreSQL driver concurrency deprecation warning remains.

## Phase 13 status

**Phase 13 tickets and user dashboard is implemented; verification results are recorded below.** Phases 6–12 provide shared seat maps, holds, realtime updates, recommendations, PostgreSQL-authoritative checkout, verified Razorpay test orders/webhooks, idempotent booking finalization, and late-payment refund reconciliation. Live Clerk, Razorpay and email provider flows remain provider-account manual checks.

## Phase 13 delivered

- Payment finalization issues one ticket per seat with a signed, non-guessable QR token. PostgreSQL stores only the token hash; a stable server-only `TICKET_QR_SECRET` is required to display and generate PDF codes.
- Added owner-scoped digital ticket pages with movie poster, showtime, format, auditorium, seats, food, paid amount, QR, refund/admission status, print styles and on-demand PDF download.
- Added admin-only ticket validation at `POST /api/admin/tickets/validate`. Row locking records the first admission and duplicate scans return conflict.
- Replaced booking placeholders with upcoming and previous booking history and owner-checked booking details. Added cancellation within configurable full-refund cutoff, ticket revocation, inventory release, and visible refund status.
- Added database-backed city, genre, projection-format and email-update preferences. Existing Clerk-protected favourites remain linked from the account dashboard.
- Added a deduplicated confirmation-email outbox and optional Resend delivery. Provider failures do not roll back bookings; owner booking details can retry delivery.
- Added `20261218120000_tickets_user_dashboard` migration for admission, preferences, email status and retained cancellation history with a partial unique active-seat index.
- Added [ticket setup and operations](TICKETS.md), plus updated architecture, database, roadmap, decisions and README guidance.

## Phase 13 verification

- `npx prisma validate` and `npx prisma generate` — passed.
- `npm run typecheck`, `npm run lint`, `npm run format:check`, and `npm run build` — passed.
- `npm test` — passed (67 unit tests), including ticket QR signing/tampering/configuration and cancellation cutoff rules.
- `npm run test:db` — passed (13 integration tests across 5 files). Payment/ticket integration covers issuance, owner isolation, PDF generation, first admission, duplicate scan rejection, cancellation ownership, refund status, and seat release.
- `npx prisma validate` — passed; `npx prisma migrate status` reports all six migrations applied and database up to date.
- `.env.local` remains Git-ignored; a check confirmed a sufficiently long local QR signing key without displaying its value.
- Live Clerk sign-in and Resend delivery were not claimed; they require configured provider accounts and a dedicated test account. Razorpay calls in the payment integration remain provider-mocked. The PostgreSQL driver emits a deprecation warning from a concurrent query in an integration run; tests pass and this is unrelated to ticket behavior.

## Phase 2 delivered

- Added Prisma ORM 7.10.1, PostgreSQL 7.10.1 adapter, PostgreSQL driver, Prisma config, generated client setup, and a development-safe singleton client factory.
- The initial schema included Auth.js-compatible identity tables. Phase 4 establishes Clerk as the exclusive provider; legacy tables remain only as deprecated database compatibility remnants. The rest of the schema includes city/movie/genre/language/cast/crew catalog; cinemas/event venues; auditoriums/layout versions/rows/aisles/coordinates; seat categories; showtimes and showtime-specific inventory; booking/payment/refund/ticket; food orders; coupons; reviews/favourites; notifications; and audit logs.
- Added compound foreign keys so every showtime-seat row uses a seat from the showtime's exact auditorium layout version.
- Added unique keys, indexes, money snapshots as integer minor units, and migration-level domain checks/partial indexes.
- Created one initial migration and applied it to the previously empty local PostgreSQL database.
- Added repeatable, explicit-ID demo seed data and database verification/integration checks.
- Updated README, database architecture, decisions, roadmap, and progress docs for the approved database phase.

## Verification results

- `npm ci` — passed; Prisma Client generated through `postinstall`; `npm audit` reports 0 vulnerabilities. npm still warns that `eslint-config-next`'s bundled React/a11y/import plugins declare ESLint peer support only through 9; lint passes with ESLint 10.
- `npx prisma validate` — passed.
- `npx prisma migrate status` — one migration found; database is up to date.
- `npx prisma db seed` — passed and re-run without duplicating fixtures.
- `npm run db:verify` — passed: 3 cities, 3 movies, 3 cinemas, 5 auditoriums, 276 seats, 7 showtimes, 398 showtime-seat records.
- `npm run test:db` — passed (5 PostgreSQL integration checks for layout-version consistency, duplicate inventory rejection, database checks, and BigInt minor-unit prices).
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run format:check`, and `npm run build` — all passed.
- PostgreSQL 16 and Redis 7 containers are running and healthy. Redis remains provisioned for its later realtime phase.

## Phase 2 approval record

Phase 2 was reviewed and approved before Phase 3 implementation began.

## Status vocabulary

- **Planned:** described here, not implemented.
- **In progress:** actively being implemented in the currently approved phase.
- **Done:** acceptance criteria met and checks run with results recorded.

## Phase 3 delivered

- Replaced the foundation landing page with an original responsive CineView 3D design system: charcoal surfaces, cinematic red accents, clear type scale, reduced-motion support, focus states, and reusable navigation, buttons, badges, dialogs, skeletons, cards, empty states, and section headings.
- Added a data-backed featured carousel, now showing, coming soon, trending, recommendations, cinema formats, events, promo banner, and footer. Movie ranking and format tiles derive from seeded records; unavailable sports and plays data is identified with empty states.
- Added database-backed city selection, global movie/event search, seeded genre chips, movie catalog filtering, event listings, and working Movies, Events, Sports, Plays, Offers, sign-in, and auditorium navigation destinations. Booking, payment, and sign-in actions remain clearly outside this phase.
- Added original locally generated artwork for the three fictional demo movies. Artwork paths are persisted in the deterministic seed; no TMDB credentials or third-party artwork are required.
- Updated the README, architecture notes, roadmap, and this progress log.

## Phase 3 verification

- `npm run lint` — passed.
- `npm run typecheck` — passed.
- `npm test` — passed (1 unit test).
- `npm run test:db` — passed (5 PostgreSQL integration tests).
- `npm run db:seed` — passed after adding the local artwork paths; rerun remains idempotent.
- `npm run db:verify` — passed: 3 cities, 3 movies, 3 cinemas, 5 auditoriums, 276 seats, 7 showtimes, and 398 showtime-seat rows.
- `npm run build` — passed.
- `npm run format:check` — passed after formatting Phase 3 files.
- Browser review at the available 751 CSS-pixel viewport confirmed the tablet layout and image rendering. Browser interaction checks confirmed city switching, filtered movie search, accessible movie quick-view opening and Escape dismissal, and working category navigation. Mobile-specific native viewport emulation and automated axe scanning were not available in the connected browser; mobile breakpoints and semantic labels/focus behavior were reviewed in the markup.

## Next step

Review Phase 4. Do not begin Phase 5 until approved.

## Phase 4 delivered

- Added Clerk 7.15.1 as the only active authentication provider for Next.js 16.5.2. `ClerkProvider` is enabled only when both fresh publishable and secret keys exist. With credentials absent, the public catalog remains available, auth pages show setup instructions, protected pages redirect to `/auth-unavailable`, and `/api/me` fails closed with 503.
- Added catch-all sign-in/sign-up flows, Clerk profile and account settings, signed-in avatar/menu and My Bookings navigation, dark cinematic appearance, same-site redirect validation, and Clerk's built-in account/security controls.
- Added local user synchronization by unique Clerk ID, verified-primary-email fallback provisioning, database-owned CUSTOMER/ADMIN roles, RBAC and booking/ticket ownership helpers, and an audited operator-only admin provisioning script.
- Added signature-verified Clerk webhooks with transactional event-ID deduplication, stale event rejection, deletion tombstones, PII deactivation/anonymization, and retention of local user IDs and booking/payment relationships. No client metadata can update roles.
- Added protected customer/admin route shells and `/api/me`. Future state-changing business endpoints still need their own authorization and abuse controls when implemented.
- Added `ClerkWebhookEvent` and additive user identity/status/role fields. Deprecated `Account`, `Session`, `VerificationToken`, and `SeatHold.sessionToken` schema remnants remain because removing database objects could destroy deployed data. No runtime code uses them for authentication, and new holds must use Clerk-linked `userId` only.
- Added `.env.example`, Clerk setup and ngrok webhook steps, Google/MFA dashboard notes, a credential-dependent Clerk Playwright suite, unit and database integration coverage, and updated project docs.

## Phase 4 verification

- Additive Prisma migration `20261217120000_clerk_user_management` applied successfully; Prisma schema validates and migration status is up to date.
- `npm run lint`, `npm run typecheck`, `npm test` (10 unit tests), `npm run test:db` (9 PostgreSQL integration tests), `npm run db:verify`, `npm run format:check`, and `npm run build` — passed.
- Started the production server and checked protected routes without Clerk credentials: `/bookings`, `/admin`, `/checkout`, and `/favourites` redirect to `/auth-unavailable`; `/api/me` returns 503; `/sign-in` renders setup state.
- `npm run test:e2e` was not run because it requires rotated Clerk development keys and a Clerk instance. No live registration, login, OTP, Google OAuth, password reset, MFA, webhook signature delivery, or signed-in administrator flow is claimed as verified.
- `.env.local` was not created or modified. Rotate the secret that was exposed in chat before configuring credentials. The code uses placeholders only.

## Clerk compatibility audit

- No Auth.js, NextAuth, `@auth/*`, password-hashing, or custom auth-session package is declared in `package.json` or installed as a direct dependency. Repository source has no Auth.js/NextAuth runtime imports or authentication configuration.
- Runtime authentication uses `@clerk/nextjs`, `clerkMiddleware` in `src/proxy.ts`, official Clerk server helpers, and the centralized CineView authorization layer. Auth tests use `@clerk/testing` and Playwright.
- The Prisma schema still includes deprecated Auth.js-compatible `Account`, `Session`, and `VerificationToken` tables and `SeatHold.sessionToken`. They are not used by authentication code. The remaining `Session` relation supports the old schema's anonymous-hold shape, which conflicts with the new mandatory authenticated-hold policy if reused.
- No schema objects were dropped: cleanup could destroy data outside this local database and requires a separately reviewed migration. Phase 5 must not use the legacy session-token path; a cleanup migration can be proposed and reviewed separately.
- The mandatory rules in `AGENTS.md` now govern all phases and override historical auth references in this roadmap.

## Phase 5 delivered

- Added the additive Prisma migration `20261217143000_movie_cinema_discovery`: provider vote fields on Movie, custom labels on Auditorium/Showtime, configurable standard/3D/IMAX/IMAX Laser/Dolby/4DX/MX4D/ScreenX/other formats, and typed `CinemaFacility` rows.
- Added a server-only, Zod-validated TMDB adapter using the bearer read-access token from `TMDB_API_KEY`, with regional search/now-playing/upcoming/details, image path handling, certification, cast/crew, and official YouTube trailer selection. Metadata is upserted by TMDB ID; TMDB ratings remain distinct from CineView reviews. Missing token or TMDB outage preserves seeded/local catalog reads.
- Replaced the old movie catalog with server-side search, genre/language/format/availability filters, Now Showing and Coming Soon results; added detail pages for poster/backdrop, synopsis/runtime/certification, credits, ratings/reviews, optional trailer, favourites, dates, local cinema schedules, format/language, price, and local booking preview links.
- Added cinema directory/detail pages with facility labels, timezone-aware date selectors, local showtimes, format labels, and ticket price ranges. Directory navigation preserves selected showtime date. Added About & Credits with TMDB logo and required attribution notice. `.env.example` documents the server-only token.
- Added Clerk-authorized Server Actions for favourite and review mutations, and a `/favourites` page backed by the internal authenticated user. No client-supplied user IDs are accepted.
- Added deterministic facility fixtures and a coming-soon movie fixture. Seed is repeatable. The booking route validates a local scheduled Showtime and explicitly identifies itself as a preview; seat selection, seat holds, payment, and ticket issuance are not represented as implemented.
- Added timezone/date unit tests and Playwright catalog coverage for search, genre/language/availability filters, coming soon, detail-to-preview navigation, cinema date preservation, category navigation, responsive widths, and labeled search controls.

## Phase 5 verification

- Applied additive migration `20261217143000_movie_cinema_discovery`; no tables/columns were dropped.
- `npm run db:seed` and `npm run db:verify` — passed; 3 cities, 3 movies, 3 cinemas, 5 auditoriums, 276 seats, 7 showtimes, 398 showtime-seat rows.
- `npm run test:db` — passed (9 PostgreSQL integration tests).
- `npm test` — passed (13 unit tests, including local timezone/DST date ranges).
- `npx prisma validate` and `npx prisma migrate status` — passed; migrations are up to date.
- `npm run lint`, `npm run typecheck`, `npm test` (13 unit tests), `npm run test:db` (9 database integration tests), and `npm run format:check` — passed.
- `npm run build` — passed; all app routes compile with Next.js 16.5.2 and cache components enabled.
- `npm run test:e2e:catalog` — passed (4 Playwright tests): movie search and genre/language/availability/projection-format filtering; coming-soon results; movie detail to local showtime preview; cinema date preservation and navigation; and mobile/tablet/desktop widths at 390, 768, and 1280px without horizontal overflow. Checks also cover labeled search/filters and keyboard focus order. No automated axe scan was run.
- Added `allowedDevOrigins` for Playwright's 127.0.0.1 development host and ignored generated Playwright result files.
- At the original Phase 5 completion point, live TMDB access was not configured; Phase 5.1 live connection results are recorded below.

## Current phase gate

Phase 5.1 signed-in Clerk verification remains open. The user explicitly approved Phase 6; do not proceed to Phase 7 without approval.

## Phase 5.1 live integration verification

- Configured the TMDB Read Access Token in ignored `.env.local`; the v3 key is not needed. Credentials are only sent by the server-side Bearer adapter. The Clerk publishable and secret configuration is also present in `.env.local`; Clerk's test setup proves the configured test instance is reachable without exposing values.
- Direct live responses verified HTTP 200 for now-playing, upcoming, popular, search, details, genres, languages, and movie images. A detail response included runtime, rating, certification, cast/crew, and trailers. The TMDB image CDN returned an image response. This proves API reachability, not a complete successful browser flow.
- Adapter unit tests cover missing credentials, authorization/rate/server errors, network errors, empty results, incomplete image/trailer metadata, Bearer auth, and 30-minute cache settings. Existing fallback stays database-backed. Movie metadata sync does not write cinema, auditorium, showtime, price, or seat-inventory rows.
- Fixed genre synchronization to match existing genres by unique name, and made incomplete metadata preserve existing synopsis, release date, images, genres, cast, and crew. Database sync checks metadata matching by TMDB ID.
- TMDB attribution and logo remain in `/about`. README, architecture and decisions document non-commercial API terms, commercial licensing review, and no-endorsement language.
- Fixed a verified Clerk Core 3 regression found by browser testing: the shared account controls used removed `SignedIn`/`SignedOut` components, which threw during render. They now use the official `Show` component.
- Clerk credentials are present in ignored `.env.local`; Clerk's test setup and signed-out redirect/API tests pass. Registration, successful login/logout, persistence, favourite/review writes, cross-user isolation, and customer/admin access have not been verified with a signed-in test account. Ask the user to sign in with a dedicated development test account before running those checks; do not bypass Clerk.
- `git check-ignore` confirms `.env.local` is ignored. Credential-pattern scans found no matching API tokens or JWTs in the working tree or accessible Git history. Previously pasted TMDB credentials remain exposed in conversation and should be rotated. The previously pasted Clerk secret was rotated by the user.
- Passing checks after the compatibility fix: 22 unit tests, 10 PostgreSQL integration tests, 5 catalog Playwright tests (including live search, images, movie detail and trailer playback), 4 Clerk signed-out Playwright tests, Prisma validation and migration status, type checking, lint, formatting, database verification, and production build. Clerk signed-out e2e checks cover sign-in redirection, `/api/me` (401), and protected customer/admin routes. PostgreSQL integration tests cover Clerk profile sync, stale updates, deletion, and rejecting client-supplied role elevation.
- Remaining manual verification: use a dedicated Clerk development test account to complete registration, sign in, and sign out in the browser. Then verify a real session provisions and resolves its internal PostgreSQL user, CUSTOMER access, a provisioned ADMIN access check, favourite add/remove/refresh persistence, review validation/write, and cross-user isolation. No authentication bypass is permitted.
- Security audit: `.env.local` is ignored. Credential-shaped scans found no matching Clerk keys, TMDB tokens/API keys, webhook secrets, or JWTs in the working tree or accessible Git history. No history rewrite was performed. The Clerk secret pasted earlier was rotated by the user. The TMDB Read Access Token and v3 API key were pasted in the conversation and should also be rotated; only the read token is used by the app.

## Phase 6 — Interactive 2D seat selection

- Added Zustand 5.1.0 using the vanilla `createStore` API and a provider-scoped store. It holds stable selected seat IDs, enforces availability and ticket quantity, reconciles with current inventory, and resets when the showtime changes. The future 3D surface can use this same provider and action model.
- Replaced the booking preview with a data-driven seat map built from the selected show's published `LayoutVersion`, rows, aisle points, seat x/z coordinates, accessibility flags, categories, and per-showtime prices/status. It includes screen geometry, visible row/seat labels, accessible status names, disabled booked/held seats, mobile pan/zoom controls, ticket quantity, summary, fare breakdown, and a 2D/3D tab where the 3D tab is marked Phase 7 pending.
- Added `GET` and `POST /api/showtimes/[showtimeId]/seats`. Responses bypass caching. The server validates showtime status, unique known IDs, current status, and subtotal using PostgreSQL. Expired/released holds display available. The endpoint never mutates inventory or creates a `SeatHold`; the page explicitly says selection/recheck does not reserve seats.
- No migration was needed; the existing layout and `ShowtimeSeat` schema supplies all required data. Added unit and Playwright coverage for selection/deselection, quantity limits, pricing, invalid and unavailable IDs, inventory reconciliation, 2D/3D state sharing, and mobile/tablet/desktop overflow.
- Current acceptance is limited to selection and availability validation. An authenticated transactional hold workflow is required before the app may promise reservations. Future hold acquisition must use Clerk `requireAuth()`, a PostgreSQL internal user, and atomic inventory updates.

### Phase 6 verification

- `npm test` — passed (26 unit tests), including status/expired-hold mapping, selection and deselection, quantity limits, unavailable IDs, price subtotal, and reconciliation when a seat becomes held.
- `npm run test:db` — passed (10 PostgreSQL integration tests); no Phase 6 schema migration was needed.
- `npm run test:e2e:catalog` — passed (6 browser tests). Seat-map coverage checks server inventory loading, category prices, selecting/deselecting seats, ticket limits, 2D/3D toggle state, availability recheck without a hold, invalid and duplicate IDs, and viewport widths of 390/768/1280px without page overflow.
- `npm run lint`, `npm run typecheck`, `npm run format:check`, `npx prisma validate`, `npx prisma migrate status`, `npm run db:verify`, and `npm run build` — passed. The database has 3 cities, 3 seeded demo movies (105 total including TMDB metadata), 3 cinemas, 5 auditoriums, 276 seats, 7 showtimes, and 398 showtime-seat rows.

### Phase 6 gate

Phase 6 is complete. Stop here and wait for user approval before Phase 7 (3D auditorium viewer). Seat holds, booking confirmation, and checkout are not implemented; a successful availability recheck is not a reservation.

### Phase 11 — Real-time booking infrastructure

- Added a dedicated Socket.IO process at `src/server/realtime/server.ts`; it verifies Clerk session tokens with the official Clerk backend helper and requires an active internal PostgreSQL user before joining a showtime room.
- Added atomic, user-owned, showtime-specific holds using serializable PostgreSQL transactions and sorted `FOR UPDATE` row locks. Requests are limited to ten seats, server-side inventory and prices are authoritative, duplicate idempotency keys replay the active hold, and competing seat claims return a conflict.
- Added configurable hold expiry (default 300 seconds; capped at five minutes), owner-only release, browser-refresh recovery, expiry processing, and pending-payment booking preparation. Expired/cancelled pending booking items are removed before seats become available again. At Phase 11 delivery, payment provider processing and payment capture were deferred to Phase 12.
- Added Redis TTL keys and Pub/Sub invalidation after committed mutations. Socket clients authenticate using Clerk session tokens; on connection, room join, reconnect and seat-change notifications, browser clients reload PostgreSQL inventory for both 2D and 3D maps. Redis/realtime failures do not change the committed booking authority.
- Added an additive migration for `Booking.paymentExpiresAt`; applied it locally. Migration status is up to date, and seeded database verification remains healthy.
- Added a PostgreSQL concurrency integration test proving exactly one of two customers can acquire the same seat, plus idempotent replay coverage.
- Verification: `npm run test:concurrency` passed (2 tests); `npm run db:deploy`, `npx prisma migrate status`, and `npm run db:verify` passed. Type checking passed after Prisma Client generation.
- A live two-browser Clerk session check remains pending: it requires signing in a dedicated development account in two browser contexts. Do not report this realtime browser behavior as verified until that manual step is completed.

Phase 11 implementation is complete. The Phase 12 checkout implementation and verification status are recorded below.

## Phase 7 — Interactive 3D auditorium

- Added a lazy-loaded procedural auditorium in booking with camera presets, orbit, zoom, pan, selected seat preview, fullscreen, and a 2D fallback.
- Preserved seat selection and server availability checks across view switches. The database layout now supplies room height, screen height placement, row elevations, and seat transforms to both views without a migration.
- Added a development-only auditorium lab and Chromium coverage for mesh selection, 100–500 seats, and WebGL failure and context loss. The overview measured 19 draw calls at all three tested seat counts. See [3D engine](3D_ENGINE.md) for the triangle counts and measurement scope.
- Phase 7 ends at seat selection and availability checks. Phase 8 requires approval.

## Phase 8 — Configurable cinema format presets

- Added ten illustrative layouts and a development gallery at `/dev/auditorium/presets`.
- Reused the 3D engine and 2D selection store. Added side projection surfaces, grouped motion platforms, width-aware chairs, configurable zoom boundaries, and front wheelchair and companion spaces.
- Added coordinate, aisle, and overlap validation, along with coverage for every demo seat through the shared store.
- Verification passed with 37 unit tests, three Chromium auditorium tests, lint, type checking, and the production build. The prior seat picking regression test now passes with the hover information rendered in the main React tree.

## Phase 9 — First-person seat preview

- Added an explicit preview action, geometry-derived camera and sightline measurements, bounded look controls, adjustable field of view, previous and next navigation, fullscreen, and two live views for comparison.
- Kept preview state independent from booking selection. The panoramic gallery shows coordinated slices of the original projection pattern on the front and both side surfaces.
- Lint, type checking, the production build, 44 unit tests, and 10 Chromium tests passed. The browser tests cover front, middle, rear, corner and elevated preview seats, mouse look, the 2D entry point, and selection preservation during comparison.

## Phase 10 — Smart seat recommendations

- Added nine explainable recommendation modes with geometry, screen coverage, an obstruction estimate, comfort and price factors, plus aisle and accessibility preferences.
- Added format profiles using screen width-to-room width ratio. Heatmap scores display in both the 2D and 3D seat maps.
- Added contiguous group search that splits at aisle gaps and requires a companion seat when a wheelchair space is included. Recommendations require explicit confirmation before replacing an existing seat selection.
- Added geometry, score bounds, mode coverage, group ranking, unavailable quantity, and accessible pairing unit tests.

## Phase 12 — Checkout and payment system

- Added the six-step authenticated checkout for held seats, optional seeded popcorn/drinks/snacks/combos, coupon validation, server-computed fee/tax/discount totals, the checkout countdown, order summary and booking confirmation.
- Added server-created Razorpay test-mode orders, server-side HMAC and provider-state verification, signature-verified webhook processing independent of Clerk auth, unique webhook event idempotency, failed-payment handling and transactional booking/seat/ticket/concession finalization.
- Added a no-charge demo payment adapter when no Razorpay credentials exist. Partial Razorpay configuration and non-test keys fail closed. Raw payment-card data is handled by Razorpay Checkout and is not collected or stored by CineView.
- Late or mismatched Razorpay captures cannot reserve expired seats; they create an idempotent pending refund for reconciliation. Added an ADMIN-only refund retry route and stable provider receipt.
- Added an additive payment migration, optional fee/tax environment templates, and repeatable seeded concession menus. Fixed booking item relation creation found during integration testing.
- Automated tests cover integer pricing, coupon and concession quote validation, order idempotency, captured success, duplicate webhook delivery, failed payment, and late captured payment with pending refund. Razorpay HTTP calls are mocked in automated tests; provider dashboard/webhook delivery is not claimed as live-verified.
- Verification passed: `npm run lint`, `npm run typecheck`, `npm test` (62 tests), `npm run test:db` (13 tests across 5 files), `npm run test:e2e` (15 Chromium tests, including signed-out Clerk route checks and desktop/mobile catalog/seat-map regressions), `npx prisma validate`, `npx prisma migrate status`, `npm run db:verify`, `npm run format:check`, and `npm run build`. Database migration status is up to date. Seed verification reports 3 cities, 3 seeded movies (107 total movie rows), 3 cinemas, 5 auditoriums, 276 seats, 7 showtimes, and 398 showtime-seat rows.
- Automated Razorpay order, verification lifecycle and refund HTTP calls use mocked provider responses and signed local webhook fixtures; no live Razorpay dashboard checkout or webhook delivery was used. Signed-out browser protections pass, but authenticated checkout and payment UX have not been run with a dedicated Clerk test account. Live Razorpay processing and real refund completion remain unverified manual/operator checks.
- Database tests emit a `pg` deprecation warning about concurrent client queries; the tests pass. Browser test output includes harmless Playwright color environment warnings.

Phase 12 implementation is complete. Stop here and wait for approval before any later phase.

## Phase 15 — Additional platform features

Implemented event discovery modules for concerts, comedy, sports, theatre/plays, and workshops. Local search includes movies, cinemas, and published events. Event details support assigned-seat showtimes through existing booking infrastructure and independent GA occurrences through PostgreSQL atomic capacity claims. GA orders/tickets are marked `DEMO_CONFIRMED`; the UI states that no payment is collected.

Added authenticated support cases and owner-scoped messages, admin case triage, in-app notifications/read state, active offers, hashed-code demo vouchers, and user-specific recommendations based on saved genre preferences and favourites. Admin venue builder includes event-venue auditoriums. Cancellation cutoff remains configurable via `BOOKING_CANCEL_CUTOFF_MINUTES` and existing cancellation/refund logic.

Verification: Prisma schema valid; 10 migrations up to date; deterministic seed completed; 77 unit tests passed; 15 PostgreSQL integration tests passed, including competing GA capacity reservations; 15 Chromium tests passed, including global search, event category/detail, assigned-seat event routing, local booking navigation, and utility links; lint, type checking, formatting, database verification, and production build passed. Organizer studio access is granted by an administrator to a Clerk-linked user and scoped to assigned event venues. Clerk-authenticated customer actions were not manually exercised with a signed-in account. Paid voucher purchase/redemption, external email/push, and support-provider integration remain unavailable. GA reservations and voucher issue remain no-charge demos.

## Live regional homepage catalog update

- Changed the homepage movie shelves and featured carousel to prefer TMDB's server-fetched regional now-playing, upcoming, and popular results. Verified the Singapore (`SG`) now-playing endpoint returned a populated list; India (`IN`) is tried when Singapore returns no now-playing titles.
- Live metadata is joined to local movie records by TMDB ID. A title without a CineView PostgreSQL showtime is shown as discoverable but not bookable. The region's TMDB listing is not represented as proof of a nearby venue schedule.
- Missing credentials/provider failures retain the existing local seeded fallback with demo labels. Seeded demo movie/showtime rows were not deleted, so offline/demo behavior and related records remain available.
- Verification: live TMDB regional request returned HTTP 200 with 20 results; `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm test` (77 tests), `npm run test:e2e:catalog` (16 Chromium tests), and `npm run build` all passed. The homepage browser test asserts that live regional titles appear without seeded demo labels. No claim is made that TMDB titles have local cinema schedules; matching bookable showtimes still come from PostgreSQL.

## Dated cinema dataset import

- Added a dedicated import-only schema for external theatre listings and showtimes. It avoids inventing addresses, auditorium/layout IDs, prices, seat availability, or CineView booking inventory.
- Imported the user-supplied 2026-12-18 partial dataset for Singapore, Mumbai, and Bengaluru. Idempotent upserts covered 14 theatre listing rows and 328 screening rows; 8 supplied TMDB IDs were verified and synced with TMDB poster/backdrop, synopsis, genre, cast/crew, and certification metadata. The 11 entries without IDs also lack release years, so they remain unlinked rather than receiving speculative IDs.
- Converted local times with `Asia/Singapore` / `Asia/Kolkata` and customer queries hide screenings whose start time has passed. Imported showtimes are read-only source references, not bookable CineView inventory.
- Original source URLs are preserved. The Singapore source URL date parameters point to October while the dataset declares December 18; this discrepancy is documented and should be checked against the original pages.
- Validation: additive Prisma migration applied and up to date; schema validation, Prisma generation, TypeScript, lint, targeted formatting, and production build passed. Re-importing the same file kept the persisted totals unchanged (14 theatres, 328 showtimes), confirming the upsert keys. Browser interaction and automated tests were not run for this import task.

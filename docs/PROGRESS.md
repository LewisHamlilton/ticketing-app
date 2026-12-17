# Progress

## Current status

**Phase 5.1 verification is in progress.** Phase 5 implements optional server-side TMDB metadata, local movie/cinema discovery, showtime/date/format filtering, Clerk-protected reviews/favourites, and a schedule preview. Phase 5.1 live TMDB checks pass at the API boundary, but the browser catalog suite currently fails during rendering and the authenticated customer/admin flows still need a dedicated Clerk test-account sign-in. Seat holds, seat-map selection, checkout, payments, realtime updates, and 3D rendering remain unimplemented. Do not begin Phase 6 until these verification gaps are resolved and the user approves.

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

Phase 5.1 verification is not yet complete. Stop before Phase 6 (seat inventory and accessible 2D booking) until the verification gaps below are resolved and the user approves.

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

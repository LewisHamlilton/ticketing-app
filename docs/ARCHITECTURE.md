# Proposed Architecture

## Scope and status

This document describes the target architecture and current implementation boundary. Phases 1–4 and Phase 5 movie/cinema discovery are implemented. Seat inventory operations, booking, payment, realtime, and interactive 3D workflows remain for later approved phases. Clerk is the permanent and exclusive identity provider; see [AGENTS.md](../AGENTS.md) for the mandatory rules that govern every phase.

## System shape

```text
Browser
  ├─ Next.js App Router pages and server-rendered catalog/detail content
  ├─ Client booking UI, 2D seat map, and lazy-loaded React Three Fiber viewer
  └─ Clerk session (Clerk is the identity provider)
        │ HTTPS / server actions or route handlers
        ▼
Next.js application services
  ├─ Catalog and venue queries ── TMDB adapter (optional; seeded fallback)
  ├─ Availability and booking service ── PostgreSQL via Prisma
  ├─ Payment orchestration ── Razorpay test/live adapter (server-only secrets)
  └─ Realtime availability publisher/subscriber ── Socket.IO and Redis

Docker local environment: PostgreSQL + Redis; application runs separately during development.
```

Keep the initial deployment as a modular monolith. Define service boundaries in code without adding independently deployed services before scale or operational needs justify them.

## Application boundaries

- **Catalog:** movies/events, venues, auditoriums, formats, showtimes, and content-provider adapters. TMDB is for movie metadata, not the booking system of record.
- **Seat inventory:** server-authoritative seat status, temporary holds, expirations, and booking confirmation. Clients may optimistically reflect a pending choice but must reconcile against server state.
- **Identity:** Clerk owns credentials, sessions, verification, recovery, and identity. Official Clerk server helpers resolve the signed-in identity; `clerkUserId` links it to the internal PostgreSQL `User`. Signed webhooks synchronize profile changes. CineView roles and resource ownership remain in PostgreSQL and are checked server-side for every protected operation.
- **Payments:** payment order creation and signature/webhook verification on the server. Never trust browser-reported payment success. Keep payment provider IDs and status transitions auditable.
- **Realtime:** Socket.IO broadcasts inventory changes as a latency optimization. PostgreSQL remains authoritative; clients refetch or reconcile after disconnects and missed events.
- **Experience:** reusable responsive UI, accessible 2D seat-map path, and an optional 3D viewer loaded only where supported and useful.

## Booking and payment flow

1. Client fetches a showtime's availability and selects seats in either map. Both views use the same typed selection state.
2. Client requests a hold. The server validates the showtime, seat IDs, pricing, and current inventory in a database transaction. A database uniqueness/locking strategy prevents two active bookings from claiming the same seat.
3. Server returns a hold identifier and expiry. Redis may publish short-lived updates and schedule expiry work, but persisted hold state and database constraints determine ownership.
4. Server creates a Razorpay order for the validated amount. Client completes checkout using the provider's supported client flow.
5. Server verifies payment signature and/or webhook, validates amount and order mapping, and transitions the booking idempotently. Only verified payment can confirm seats.
6. Expired or failed holds are released safely. Retry and duplicate webhook handling must not create duplicate bookings or charges.

Exact transaction isolation, hold duration, retry behavior, and provider event handling are implementation decisions for the booking phase.

## Identity and authorization flow

The Clerk Next.js SDK provides sign-in/sign-up and profile controls. Clerk middleware initializes request context; centralized server helpers still enforce authentication, admin role, and resource ownership close to database reads. Same-site redirect validation prevents open redirects. The local user is synchronized by signed, idempotent `user.created`, `user.updated`, and `user.deleted` webhooks; first-request provisioning requires a verified primary email and never joins an existing account by email. User deletion deactivates and anonymizes identity fields but retains the internal row and related booking history. The webhook event ledger prevents retries and late profile updates from restoring a deleted account.

Before a seat hold, booking confirmation, checkout, booking-history read, ticket download, review submission, or favourite change, require Clerk-authenticated identity and resolve the internal user through `getCurrentUser()`. Protect each route handler and Server Action independently. Admin checks use the PostgreSQL role through `requireAdmin()`. Socket.IO handshakes must verify Clerk session tokens server-side and derive identity from the verified token; client-supplied user IDs are never authoritative. Clerk webhook and payment webhook signature verification must work independently of a user session. See [Authentication](AUTHENTICATION.md) for setup and operational details.

## Rendering and data loading

- Prefer server rendering for browse and detail content; isolate interactive booking controls as client components.
- Load the 3D engine dynamically and only on the seat-selection surface. Keep the 2D map available if WebGL is absent, context creation fails, or reduced-motion/data settings make 3D inappropriate.
- Validate external inputs and environment configuration with Zod at boundaries. Keep provider credentials on the server.
- Use explicit loading, error, unavailable, and empty states. Do not silently replace failed live data with mock data; show when seeded/demo mode is active.

## Cross-cutting requirements

- **Accessibility:** semantic controls, keyboard support, visible focus, screen-reader seat labels/status, sufficient contrast, and equivalent 2D controls. 3D must never be the only way to select a seat.
- **Security:** validate inputs, authorize on the server, use secure session settings, rate-limit sensitive operations, verify payment callbacks, and avoid logging secrets or unnecessary personal data.
- **Resilience:** provider failures should degrade catalog metadata or 3D presentation without compromising booking correctness. Reconnect behavior must reconcile inventory from the server.
- **Observability:** structured logs and request/booking correlation IDs without payment credentials or sensitive user data. Add metrics for hold conflicts, expiry, payment transitions, realtime disconnects, and rendering fallback.
- **Testing:** unit and integration coverage for domain rules and transaction edges; Playwright coverage for browse-to-book flows, accessibility-critical interactions, and responsive behavior. Run checks required by the approved phase.

## Deployment shape

Local development uses Docker for PostgreSQL and Redis. Production topology, hosting vendor, object storage, email/SMS, CDN, monitoring, backups, and data-retention policies remain open decisions. Secrets are supplied through deployment environment configuration and are never committed.

## Phase 3 discovery presentation

The homepage and discovery routes are React Server Components that query seeded Prisma records through `src/features/discovery/lib/data.ts`. Client components are limited to interactions that need browser state: the featured carousel, city selector, and accessible quick-view dialog. Search is submitted through URL parameters and filters movies, genres, and events on the server. A selected city scopes movies, showtimes, events, and cinema formats. Local demo images are stored in `public/images/movies` and their paths live in seeded movie rows.

The UI renders an explicit catalog-unavailable alert when PostgreSQL is offline, and category-specific empty states when a city has no matching records. Demo offers are labeled seeded data; no client action claims to complete booking, checkout, or coupon redemption.

## Phase 5 movie and cinema discovery

Movie listing/detail pages call a server-only, Zod-validated TMDB adapter and persist compatible metadata by TMDB ID. The Bearer read token is read from `TMDB_API_KEY`; responses use a 7-second request timeout and Next.js 30-minute revalidation. Search, now playing, upcoming, popular, genres, language names, details, certification, cast/crew, ratings, YouTube trailers, posters, and backdrops are supported. TMDB ratings remain separate from CineView user reviews. If the token is missing or the provider fails, catalog queries continue from PostgreSQL seed/local rows and show an explicit notice. The token is never sent to a Client Component. Posters and backdrops use TMDB's image CDN when metadata provides an image path; existing local demo art remains the fallback. Check TMDB's current [API terms](https://developer.themoviedb.org/docs/faq) before commercial use; API access is non-commercial by default. CineView is not endorsed by TMDB.

Cinema pages query only CineView's own `Showtime` and auditorium relations for showtimes, formats, prices, languages, and local booking links. Calendar ranges are calculated using the cinema's configured IANA timezone. TMDB does not provide this application's real cinema schedule or seat availability. The booking route currently verifies and displays a local showtime preview only; seat selection, holds, checkout, and tickets remain outside Phase 5.

Favourite and review Server Actions resolve the internal user through the centralized Clerk `requireAuth()` helper before reading/mutating PostgreSQL. Local reviews are unique per user/movie; provider ratings are displayed as a separate metric. TMDB attribution lives in the About & Credits route. Review submission is not permitted anonymously.

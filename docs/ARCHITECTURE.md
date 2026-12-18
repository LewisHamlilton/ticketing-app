# Proposed Architecture

## Scope and status

This document describes the target architecture and current implementation boundary. Phases 1–12 are implemented, including Phase 11 hold/realtime infrastructure and Phase 12 checkout and test-mode payment orchestration. Clerk is the permanent and exclusive identity provider; see [AGENTS.md](../AGENTS.md) for the mandatory rules that govern every phase.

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
  ├─ Ticket service ── signed one-time admission tokens + generated PDF
  ├─ Account services ── owner-scoped bookings, refunds, favourites, preferences
  ├─ Email outbox ── optional Resend transactional delivery
  └─ Realtime availability publisher/subscriber ── Socket.IO and Redis

Docker local environment: PostgreSQL + Redis; application runs separately during development.
```

Keep the initial deployment as a modular monolith. Define service boundaries in code without adding independently deployed services before scale or operational needs justify them.

## Application boundaries

- **Catalog:** movies/events, venues, auditoriums, formats, showtimes, and content-provider adapters. TMDB is for movie metadata, not the booking system of record.
- **Seat inventory:** server-authoritative seat status, temporary holds, expirations, and booking confirmation. Clients may optimistically reflect a pending choice but must reconcile against server state.
- **Identity:** Clerk owns credentials, sessions, verification, recovery, and identity. Official Clerk server helpers resolve the signed-in identity; `clerkUserId` links it to the internal PostgreSQL `User`. Signed webhooks synchronize profile changes. CineView roles and resource ownership remain in PostgreSQL and are checked server-side for every protected operation.
- **Payments:** payment order creation and signature/webhook verification on the server. Never trust browser-reported payment success. Keep payment provider IDs and status transitions auditable.
- **Tickets and account:** payment finalization creates tickets transactionally. Owner-only pages derive QR payloads from a stable server HMAC key and store only token hashes. Admin admission validation locks each ticket row and records the first scan. Booking cancellation is owner checked and releases database inventory under a transaction; refund state stays in PostgreSQL. Email delivery runs after commit from a deduplicated outbox so provider failures never roll back a booking.
- **Realtime:** Socket.IO broadcasts inventory changes as a latency optimization. PostgreSQL remains authoritative; clients refetch or reconcile after disconnects and missed events.
- **Experience:** reusable responsive UI, accessible 2D seat-map path, and an optional 3D viewer loaded only where supported and useful.

## Booking and payment flow

1. Client fetches a showtime's availability and selects seats in either map. Both views use the same typed selection state.
2. Client requests a hold. The server validates the showtime, seat IDs, pricing, and current inventory in a database transaction. A database uniqueness/locking strategy prevents two active bookings from claiming the same seat.
3. PostgreSQL `FOR UPDATE` row locks serialize claims for each showtime-seat; the transaction checks and updates the requested group. A unique idempotency key makes retries replay the active hold. Redis stores hold-key TTLs and publishes availability changes after commit.
4. An authenticated, dedicated Socket.IO process verifies Clerk session tokens and internal active-user status. Clients join showtime rooms and refetch uncached PostgreSQL seat state after connection and every notification, so missed events reconcile.
5. An expiry worker in the realtime process finds due holds and pending-payment orders, releases only seats still owned by that hold, and expires the pending order. Explicit cancellation releases the hold and removes pending booking items.
6. Checkout re-reads the active owned hold, current inventory, concessions, coupon rules and prices in PostgreSQL. Server configuration supplies optional fees and tax. Totals use integer minor units. An idempotency key binds the payment attempt to its internal user and hold.
7. Razorpay order creation is server-side and accepts only `rzp_test_` keys in this phase. The provider order amount/currency must match the stored server total. All three Razorpay credentials must be configured together; with all absent the UI uses a no-charge, labelled demo adapter, while partial configuration fails closed. Razorpay Checkout collects payment details directly; CineView does not receive or store raw card data.
8. Client-return verification checks the Razorpay HMAC, fetches provider-side payment state, and validates order, amount and currency. Independently, the raw-body Razorpay webhook route verifies the provider signature and idempotently records event IDs without requiring a Clerk session. Captured payment, booked seats, tickets and placed concessions finalize in one PostgreSQL transaction. Failed attempts remain retryable while the hold is live.
9. A capture arriving after expiry or with mismatched totals cannot claim seats. Razorpay captures create an idempotent pending refund for provider reconciliation; an authorized admin retry endpoint submits the refund using the stable provider receipt. Demo completion never moves money. See [Phase 12 progress](PROGRESS.md#phase-12--checkout-and-payment-system) for test scope and limits.

Hold duration defaults to 300 seconds and is configurable up to five minutes. PostgreSQL serializable transactions and row locks handle contention; serialization conflicts map to an unavailable-seat response. Redis failure degrades live notification but does not change the committed inventory result.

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

The homepage and discovery routes are React Server Components using `src/features/discovery/lib/data.ts`. The homepage requests TMDB's regional now-playing, upcoming, and popular lists server-side, ordered for the selected city; Singapore (`SG`) is preferred and India (`IN`) is the configured regional fallback when Singapore returns no now-playing titles. Matching TMDB metadata is synchronized to local movie records by TMDB ID. When credentials are missing or requests fail, the page falls back to local seeded catalog rows and identifies demo entries. Client components are limited to interactions that need browser state: the featured carousel, city selector, and accessible quick-view dialog. Search is submitted through URL parameters and filters movies, genres, and events on the server. Local demo images are stored in `public/images/movies` and their paths live in seeded movie rows.

The TMDB regional now-playing list is metadata about titles released/currently listed for a region; it does not verify a local cinema's schedule. The homepage only offers booking navigation for movies with a matching local PostgreSQL showtime and labels movies without one as having no CineView times. Existing seeded showtimes remain intact for demo/offline fallback and are not presented as TMDB inventory.

The UI renders an explicit catalog-unavailable alert when PostgreSQL is offline, and category-specific empty states when a city has no matching records. Demo offers and the no-charge payment adapter are labeled demo data; payment completion is not claimed until the server verifies it and commits the booking.

## Phase 5 movie and cinema discovery

Movie listing/detail pages call a server-only, Zod-validated TMDB adapter and persist compatible metadata by TMDB ID. The Bearer read token is read from `TMDB_API_KEY`; responses use a 7-second request timeout and Next.js 30-minute revalidation. Search, now playing, upcoming, popular, genres, language names, details, certification, cast/crew, ratings, YouTube trailers, posters, and backdrops are supported. TMDB ratings remain separate from CineView user reviews. If the token is missing or the provider fails, catalog queries continue from PostgreSQL seed/local rows and show an explicit notice. The token is never sent to a Client Component. Posters and backdrops use TMDB's image CDN when metadata provides an image path; existing local demo art remains the fallback. Check TMDB's current [API terms](https://developer.themoviedb.org/docs/faq) before commercial use; API access is non-commercial by default. CineView is not endorsed by TMDB.

Cinema pages query only CineView's own `Showtime` and auditorium relations for showtimes, formats, prices, languages, and local booking links. Calendar ranges are calculated using the cinema's configured IANA timezone. TMDB does not provide this application's real cinema schedule or seat availability. The booking route reads the show's published `LayoutVersion`, stable `Seat` IDs, aisle geometry, and showtime-specific `ShowtimeSeat` status/pricing from PostgreSQL. Client selection lives in a showtime-scoped Zustand vanilla store shared by the 2D map and future 3D view. `GET /api/showtimes/[showtimeId]/seats` returns uncached availability; `POST` validates unique selected seat IDs against current backend state and responds with current status and server-computed subtotal. Expired active holds are treated as available in the read model. These requests do not mutate inventory or acquire holds, so neither selection nor a successful recheck reserves seats.

The separately modeled `TheatreListing` and `ExternalShowtime` rows import dated third-party datasets without fabricating a `Cinema` address, auditorium, price, or `ShowtimeSeat`. The importer upserts theatre listings by `(cityId, slug)` and screenings by deterministic `sourceKey`; retains the supplied source URL; associates only TMDB-verified movie IDs; and converts each local wall-clock time using the existing city's IANA timezone. Customer queries filter out `startsAt < now`. These listings are read-only and link to their source; they never enter CineView's hold, checkout, or ticket system.

The seat map positions controls from persisted x/z coordinates, uses layout width/depth, row labels and aisle points, and exposes category price and accessibility attributes. Keyboard-operable native buttons, status text, quantity limits, zoom and an overflow scroll surface provide the 2D selection path. A visible 3D tab shows a Phase 7 pending state while retaining the same selected seat IDs.

Favourite and review Server Actions resolve the internal user through the centralized Clerk `requireAuth()` helper before reading/mutating PostgreSQL. Local reviews are unique per user/movie; provider ratings are displayed as a separate metric. TMDB attribution lives in the About & Credits route. Review submission is not permitted anonymously.

## Phase 15 platform extensions

Events are separate from movie metadata and stored with `EventVenue` records. A scheduled `Showtime` at an event-venue auditorium represents assigned seating and reuses published auditorium layouts, seat holds, and checkout infrastructure. Independent `EventOccurrence` rows represent general admission with event-specific capacity, currency, and integer minor-unit pricing; conditional PostgreSQL updates serialize capacity claims. Current GA reservations are labeled no-charge demos.

Global search reads the local movie, cinema, and published event catalog. Personalized movie ranking reads the signed-in internal user’s favourite movie genres and normalized genre preferences. Support cases/messages, in-app notifications, and voucher value records are PostgreSQL-backed. Support/customer actions are Clerk-authenticated and user-scoped. Vouchers store only a SHA-256 code hash and last four characters; paid voucher purchase and redemption are not implemented. Email/push support and external support integrations are unavailable until configured.

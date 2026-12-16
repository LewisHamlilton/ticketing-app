# Proposed Architecture

## Scope and status

This document describes the target architecture, not a completed product. The Phase 1 foundation scaffold exists; catalog, identity, inventory, payment, realtime, and 3D workflows are not implemented. Validate architecture details during their approved phases and record decisions before they become hard dependencies.

## System shape

```text
Browser
  ├─ Next.js App Router pages and server-rendered catalog/detail content
  ├─ Client booking UI, 2D seat map, and lazy-loaded React Three Fiber viewer
  └─ Auth.js session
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
- **Identity:** Auth.js session and user identity. Authorization is enforced server-side for every protected operation.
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

# Architecture Decisions

This log captures current proposals. Items marked **proposed** are not implementation commitments until the relevant phase is approved.

## D-001: Use a modular monolith initially — proposed

**Decision:** Keep the first product in one Next.js application with clear catalog, identity, inventory, booking, payment, and realtime boundaries.

**Reason:** The booking domain benefits from direct transactional boundaries; separate services would add deployment and consistency costs before scale is known.

**Revisit when:** independent scaling, team ownership, or reliability requirements justify extraction.

## D-002: PostgreSQL is authoritative for inventory — proposed

**Decision:** Use database transactions and constraints as the final arbiter of seat ownership. Redis and Socket.IO distribute updates but do not grant seats.

**Reason:** Cache/realtime state can expire or disconnect; persistent transactional constraints protect against double booking.

## D-003: Keep 2D and 3D on one seat identity and state model — proposed

**Decision:** Both views render stable seat IDs and use the same selection and server reconciliation model.

**Reason:** This prevents visual state divergence and preserves an equivalent accessible booking path.

## D-004: Treat external catalog providers as adapters — proposed

**Decision:** Isolate TMDB and payment provider APIs behind typed server-side boundaries; seeded demo data is the no-credential path.

**Reason:** Provider availability and APIs can change; core domain behavior should remain testable without credentials.

## D-005: Use npm and the Phase 1 stable dependency set — accepted for Phase 1

**Decision:** Use npm with `package-lock.json` and Node.js 24.x (minimum 24.10.0). Phase 1 uses Next.js 16.5.2 / React 19.3.1, Tailwind CSS 4.3.3, ESLint 10, TypeScript 5, shadcn/ui 4.24.1, Prettier, and Vitest.

**Constraints:** Verify React Three Fiber/Three.js/Drei, Prisma/PostgreSQL, and Auth.js compatibility when those dependencies are added in their phases; avoid unreviewed prereleases.

## D-006: Determine booking inventory representation — open

**Decision needed:** Compare explicit per-showtime seat inventory rows with a derived allocation model. Select the simplest design that supports atomic multi-seat holds, expiry, and reliable availability queries.

## D-007: Determine hosting and operational services — open

**Decision needed:** Choose deployment target, managed database/cache, email/notification provider, monitoring, backups, and data retention before production planning.

## D-008: Set 3D accuracy and performance budgets — open

**Decision needed:** Define sightline calibration sources, geometry validation ownership, supported device baseline, numeric bundle/frame-time budgets, and recommendation preference weights during Phase 4.

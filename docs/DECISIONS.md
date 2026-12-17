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

**Decision:** Use npm with `package-lock.json` and Node.js 24.x (minimum 24.10.0). The foundation uses Next.js 16.5.2 / React 19.3.1, Tailwind CSS 4.3.3, ESLint 10, TypeScript 5, shadcn/ui 4.24.1, Prettier, and Vitest. Phase 2 adds Prisma ORM 7.10.1, `@prisma/adapter-pg` 7.10.1, and PostgreSQL 16.

**Constraints:** Verify React Three Fiber/Three.js/Drei and Prisma/PostgreSQL compatibility as they are added; Clerk replaces Auth.js for identity. Avoid unreviewed prereleases.

## D-006: Store availability per showtime and seat — accepted in Phase 2

**Decision:** Create one `ShowtimeSeat` row for every enabled seat in a show's referenced auditorium layout version. Its composite key is `(showtimeId, seatId)` and its foreign keys require the same layout version and auditorium as both parent records. Holds point to the inventory row; `BookingItem` has a unique showtime-seat key.

**Reason:** The row can be atomically conditionally updated and unique constraints prevent duplicate inventory or bookings. PostgreSQL remains authoritative; Redis is a notification/cache layer only.

## D-007: Determine hosting and operational services — open

**Decision needed:** Choose deployment target, managed database/cache, email/notification provider, monitoring, backups, and data retention before production planning.

## D-008: Set 3D accuracy and performance budgets — open

**Decision needed:** Define sightline calibration sources, geometry validation ownership, supported device baseline, numeric bundle/frame-time budgets, and recommendation preference weights during Phase 6.

## D-009: Use Clerk exclusively for identity; keep CineView authorization local — permanent

**Decision:** Clerk is the permanent, exclusive provider for authentication, identity, sessions, registration, login, and recovery. Store its immutable user ID on the local `User` row. Keep customer/admin roles and booking ownership in PostgreSQL. Synchronize profile changes through signature-verified, idempotent webhooks and retain deletion tombstones. These requirements apply to all phases and supersede conflicting roadmap text.

**Reason:** This keeps password/session handling with a dedicated identity provider while preserving transactional user relationships and backend-owned authorization in CineView. Email matching is not safe account linking; local users are mapped only by Clerk user ID.

**Security constraints:** Never reuse exposed secrets, never grant roles from browser-controlled claims, never log webhook payloads or credentials, validate same-site redirect targets, and preserve transaction history when deactivating an identity.

## D-010: Preserve but never use legacy Auth.js schema remnants — accepted for compatibility audit

**Decision:** No Auth.js or NextAuth runtime dependency, import, or configuration is permitted. The unused Prisma `Account`, `Session`, and `VerificationToken` models and `SeatHold.sessionToken` remain temporarily because removing corresponding deployed tables, columns, or relations could destroy data. New code must not read or write them for authentication or seat-hold ownership. New holds require a Clerk-authenticated internal user.

**Revisit when:** A separately reviewed migration plan confirms deployed data handling and preserves required booking/hold history. No destructive schema operation is authorized by this decision.

## D-011: Keep movie metadata separate from local showtime inventory — Phase 5

**Decision:** TMDB is an optional server-side source for movie metadata, ratings, credits, certification, trailers, and images. CineView PostgreSQL remains authoritative for Cinema, Auditorium, Showtime, schedule, format, price, and seat inventory. TMDB discovery never creates a bookable showtime.

**Reason:** Provider movie data does not represent verified inventory at CineView cinemas. The separation prevents discovery metadata from being presented as a real ticket schedule and allows seeded records to keep the experience usable when credentials or TMDB are unavailable.

**Constraints:** Use server-only `TMDB_API_KEY`, validate provider responses, retain local seed fallback, calculate date ranges in cinema-local time, and label the booking route as a preview until the approved booking phase exists. Display TMDB scores distinctly from CineView reviews. Attribute TMDB in About & Credits. Check commercial licensing with TMDB before monetized use.

**Phase 5.1 verification:** The adapter uses the TMDB Read Access Token as a Bearer credential, 7-second request timeout, and 30-minute Next.js revalidation. The v3 API key is not required by the current implementation. Follow TMDB's current API terms and obtain commercial licensing before launch; do not imply endorsement.

## D-012: Phase 5 booking links resolve to a schedule preview

**Decision:** Movie/cinema showtimes link to `/booking?showtimeId=...`; this route validates a scheduled local showtime and displays its movie, location, format, language, date, and starting price. It does not select or hold seats, confirm a booking, or take payment.

**Reason:** Phase 5 includes a connected discovery flow but does not implement the later seat-inventory, booking, or payment milestones. A clear preview connects the routes without claiming unimplemented behavior.

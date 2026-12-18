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

## D-013: Prefer live regional catalog on homepage

**Decision:** When TMDB credentials and regional results are available, the homepage uses TMDB's now-playing, upcoming, and popular lists instead of mixing seeded demo movies into the live catalog. Request the selected region first (Singapore by default); if its now-playing list is empty, try India. If TMDB is unavailable, retain the seeded/local catalog and visibly identify it as demo fallback.

**Reason:** The homepage should show current regional movie metadata, while the local database remains the only authority for CineView schedules, ticket prices, and seat availability.

**Constraints:** TMDB listing membership does not guarantee a title is playing at a CineView cinema. A title without a matching local showtime must not be represented as bookable. Seed rows are retained for offline fallback and related demo inventory; do not delete them as part of this presentation change.

## D-012: Phase 5 booking links resolve to a schedule preview

**Decision:** Movie/cinema showtimes link to `/booking?showtimeId=...`; this route validates a scheduled local showtime and displays its movie, location, format, language, date, and starting price. It does not select or hold seats, confirm a booking, or take payment.

**Reason:** Phase 5 includes a connected discovery flow but does not implement the later seat-inventory, booking, or payment milestones. A clear preview connects the routes without claiming unimplemented behavior.

## D-013: Keep seat selection separate from reservation — Phase 6

**Decision:** Render the published auditorium layout and server-owned `ShowtimeSeat` inventory in the 2D seat map. Use a showtime-scoped Zustand store for selected seat IDs, and revalidate those IDs and the subtotal against PostgreSQL on request. Selection and revalidation never create a hold or booking.

**Reason:** A browser selection can become stale immediately. Only a separately authorized, transactional hold operation can reserve inventory. Phase 6's current UI must communicate that distinction clearly.

**Constraints:** The server returns current availability with `Cache-Control: private, no-store`; the client cannot submit prices or status. Future hold acquisition must require Clerk identity, map it to an internal user, and be atomic in PostgreSQL. The future 3D map must use this same store and stable seat IDs.

## D-014: PostgreSQL-authoritative holds with Redis invalidation — Phase 11

**Decision:** Acquire and release holds in serializable PostgreSQL transactions with sorted row locks. Namespace idempotency keys by internal user. Keep Redis TTL keys and Pub/Sub as expiry and notification infrastructure only. Run Socket.IO in a dedicated Node process and verify Clerk session tokens plus active internal-user status on connection. Reconcile browser seat state by fetching PostgreSQL inventory after joining/reconnecting and after change events.

**Reason:** Redis atomic commands alone cannot protect the relational booking constraints or coordinate order/payment records. The database must remain the source of truth during Redis or socket outages and concurrent seat requests.

**Constraints:** Five-minute maximum hold window. Pending-payment booking records expire with their seat hold; pending items are removed before a seat is made available again. The current endpoint prepares a pending booking but does not process payment or mark seats booked. Browser session-to-session live behavior requires a Clerk-authenticated manual check.

## D-015: Server-authoritative checkout and verified test payments — Phase 12

**Decision:** Recompute checkout totals from held PostgreSQL seat prices, cinema concession prices, active coupon rules, and server-configured fee/tax values. Persist integer minor-unit snapshots. Create Razorpay orders only on the server and accept only `rzp_test_` keys during this phase. Verify browser-return signatures and query provider payment status; independently verify raw-body webhook signatures and deduplicate provider event IDs. Confirm payment, seats, booking, ticket codes and concessions in one database transaction.

**Reason:** Browser-provided amounts and success callbacks are untrusted, and payment capture can arrive after a seat hold expires. PostgreSQL remains authoritative for inventory and payment-to-booking mapping.

**Constraints:** Razorpay credentials stay server-side and must be configured as a complete set. With all three absent, the explicitly labelled DEMO adapter performs a no-charge local state transition; partial credentials fail closed. Never collect or store raw payment instrument data. Late/mismatched captures cannot book seats and create an idempotent pending refund for reconciliation. The refund retry route requires the PostgreSQL `ADMIN` role. Automated provider responses are mocked; real Razorpay dashboard configuration and event delivery are operator checks.

## D-016: Issue tickets with signed one-use admission codes — Phase 13

**Decision:** Create one ticket per booked seat inside payment finalization. Sign opaque random ticket identifiers with a server-only `TICKET_QR_SECRET`, store only a SHA-256 token hash, and authorize admission validation with the local PostgreSQL `ADMIN` role. Lock the ticket row while recording its first admission. Keep owner-scoped ticket pages and PDFs private; generate PDFs on demand. Email delivery uses a deduplicated outbox so provider failures cannot roll back a committed booking.

**Cancellation:** Permit customer cancellation through a configurable cutoff (120 minutes by default) for a full refund. In one serializable database transaction, retain booking/item history, revoke tickets, deactivate seat items, release inventory and create an idempotent refund. Provider refund state can remain pending and visible for reconciliation.

**Constraints:** Keep the HMAC key stable; changing it invalidates previously saved QR images/PDFs. A DEMO refund is only a local status transition and moves no money. Live email delivery requires a verified Resend sender. Admission validation is an authenticated admin endpoint only.

## D-017: Keep general-admission inventory separate from auditorium geometry — Phase 15

**Decision:** Use event `Showtime` records and published layout/seat inventory for assigned-seating events. Use `EventOccurrence` capacity and atomic PostgreSQL claims for general admission. Event venue auditoriums may have independently configured layouts in the shared Builder. GA occurrences do not require cinema auditorium records or fabricated seat IDs.

Support cases and in-app notifications use authenticated PostgreSQL records. Voucher codes are generated and displayed once; only a SHA-256 digest and last four characters are stored. GA reservations and voucher issuing remain explicitly no-charge demos until payment/redemption workflows exist. Signed-in movie recommendations use saved genre preferences and favourite movie genres; signed-out users receive general catalog ranking.

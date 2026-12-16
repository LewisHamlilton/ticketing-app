# Proposed Database Design

This is a conceptual model for review. No Prisma schema or database has been created. Adjust names and cardinalities during the approved inventory phase before migration.

## Core entities

| Entity         | Purpose and important fields                                                                                                                                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User`         | Auth.js identity mapping, profile fields needed by the product, timestamps. Use the adapter-compatible account/session tables if the selected Auth.js setup requires them.                                                              |
| `Movie`        | External TMDB ID (nullable), title, overview, release date, language, poster/backdrop references, metadata source and update time.                                                                                                      |
| `Event`        | Non-movie event title, description, category, and optional external metadata.                                                                                                                                                           |
| `Venue`        | Name, address/location, timezone, accessibility and operational metadata.                                                                                                                                                               |
| `Auditorium`   | Venue relation, name, format/preset, geometry configuration version, seat layout version.                                                                                                                                               |
| `Seat`         | Auditorium-local stable ID/label, row, seat number, coordinates, row elevation, category, enabled/accessibility flags. Geometry is configuration, not availability.                                                                     |
| `Showtime`     | Movie or event relation, auditorium, start/end time, format, currency, status, base pricing reference. Enforce valid time and auditorium relationships.                                                                                 |
| `ShowtimeSeat` | Inventory for a seat at a showtime: seat/showtime, status, active hold/booking reference or version. Unique `(showtimeId, seatId)`. Alternatively derive inventory from holds/bookings only if query and locking semantics remain safe. |
| `SeatHold`     | User/session reference, showtime, expiry, lifecycle status, idempotency key, timestamps. Hold membership is represented by `SeatHoldSeat` rows.                                                                                         |
| `SeatHoldSeat` | Hold and showtime-seat references; unique active ownership enforced transactionally and by database constraints/index design.                                                                                                           |
| `Booking`      | User, showtime, status, total/currency, pricing snapshot, confirmation reference, timestamps.                                                                                                                                           |
| `BookingSeat`  | Booking and showtime-seat references, price/category snapshot, unique showtime-seat allocation.                                                                                                                                         |
| `Payment`      | Booking, provider, provider order/payment IDs, amount/currency, status, verification timestamps, sanitized event references. Provider IDs should have appropriate uniqueness constraints.                                               |
| `PaymentEvent` | Idempotency key/provider event ID, received/processed status and timestamps for webhook audit and retry. Avoid storing unnecessary raw sensitive payloads.                                                                              |

## State and integrity rules

- Store money as integer minor units plus ISO currency; snapshot charged price on booking/seat rows so later price changes do not rewrite history.
- Use UTC timestamps and retain the venue timezone for display and schedule interpretation.
- Use explicit enums or constrained status fields for hold, booking, payment, and showtime transitions. Validate transitions in domain services.
- Use foreign keys, uniqueness constraints, and indexes for showtime lookup, venue/time browse, expiry scans, user bookings, and provider event/idempotency lookup.
- Prevent overlapping active allocations for one `(showtimeId, seatId)` with a transaction/locking strategy that is valid for PostgreSQL. Partial unique indexes may be needed; verify Prisma migration support and use a reviewed SQL migration when necessary.
- Keep geometry configuration versioned separately from inventory. Seat IDs must remain stable across 2D/3D representations.

## Hold and confirmation transaction outline

1. Begin a database transaction; validate showtime is bookable and the requested seat set is unique, enabled, and belongs to its auditorium.
2. Lock or atomically claim inventory rows. Reject the entire request if any requested seat is unavailable; do not partially hold silently.
3. Create the hold and join rows with an expiry and idempotency key. Commit before notifying other clients.
4. Payment verification transitions the booking and its inventory atomically. A failed or expired flow releases inventory only if the same hold still owns it.
5. Expiry workers claim expired holds safely and idempotently. Redis may trigger work promptly, but periodic database reconciliation handles missed jobs.

The exact schema strategy (explicit per-showtime inventory versus deriving availability), lock mode, expiry duration, and isolation level remain to be selected and stress-tested in Phase 3.

## Data lifecycle and privacy

Define retention and deletion behavior for user data, expired holds, payment metadata, and audit events before production. Keep only provider identifiers and verification evidence needed for support/accounting; do not store card details. Add backup, restore, and migration procedures before launch.

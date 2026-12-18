# Database Architecture

## Status

Implemented through Phase 12. The PostgreSQL schema lives in `prisma/schema.prisma`; `prisma/migrations/` contains reviewed SQL; the repeatable local seed is `prisma/seed.ts`. Phase 11 adds database-authoritative seat holds; Phase 12 snapshots fees, tax and discounts and records verified payment/webhook/refund lifecycle state.

## Technology and conventions

- PostgreSQL 16 is the source of truth. Redis is not used for inventory ownership.
- Prisma ORM 7.10.1 uses the PostgreSQL driver adapter (`@prisma/adapter-pg`) and `pg`.
- `prisma.config.ts` loads `.env`, points to the schema and migration directory, and configures the explicit Prisma 7 seed command.
- Primary IDs are opaque strings generated with `cuid()` in application writes. Seed rows use stable explicit IDs for repeatability.
- Timestamps are stored at millisecond precision; application values are UTC instants. City, cinema, and event-venue rows retain IANA timezone IDs for local display.
- All monetary amounts use signed `BIGINT` integer minor units plus an ISO 4217 currency code (`CHAR(3)`). Convert `BigInt` to a decimal string at JSON boundaries.
- Movie and event metadata includes source markers. Seeded titles, performers, showtimes, reviews, and coupon are synthetic local fixtures, not live TMDB data or offers. TMDB metadata is optional and syncs into the movie catalog; showtimes and inventory are always CineView-managed records.

## Model groups and relationships

| Domain                    | Models and relationships                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity                  | `User` has a unique nullable `clerkUserId`, profile fields, verified email timestamp, `CUSTOMER`/`ADMIN` role, `ACTIVE`/`DEACTIVATED` status, event timestamps, and soft deletion timestamp. `ClerkWebhookEvent` records processed event IDs and per-user event order. The schema still contains deprecated Auth.js-compatible `Account`, `Session`, and `VerificationToken` tables as data-preservation remnants. No runtime code uses them for authentication. `Session` and `SeatHold.sessionToken` are legacy schema links only; new seat holds must use a Clerk-linked `User`.                                                               |
| Geography and cinema      | `City` has `Cinema` and `EventVenue` records. A `Cinema` has `Auditorium` halls, concession `FoodItem`s, and typed `CinemaFacility` rows unique per cinema/facility. `Auditorium` and `Showtime` carry a configurable projection format; `OTHER` may carry a display label. An `EventVenue` also has halls, allowing events to use the same seat inventory model. An auditorium must belong to exactly one cinema or event venue.                                                                                                                                                                                                                 |
| Catalog                   | `Movie` relates to `Genre` through `MovieGenre`, to audio `Language`s through `MovieLanguage`, to an original language, to `Cast` through `MovieCast`, and to `Crew` through `MovieCrew`. TMDB ID is optional and unique. `tmdbVoteAverage` and `tmdbVoteCount` distinguish provider ratings from CineView `Review` rows. Poster/backdrop paths and certification/runtime are metadata fields.                                                                                                                                                                                                                                                    |
| Auditorium geometry       | `Auditorium` owns named `AuditoriumLayout`s. Each layout has numbered `LayoutVersion`s with dimensions, screen type/geometry, and publication state. A version owns `LayoutRow`s, `LayoutAisle`s and ordered `LayoutAislePoint`s, and `Seat`s.                                                                                                                                                                                                                                                                                                                                                                                                    |
| Seat definition           | Each `Seat` has a stable unique ID and layout version; row ID/label; positive seat number and unique code; X/Y/Z position in metres; X/Y/Z rotation in degrees; category; enabled state; and wheelchair, transfer, companion, extra-legroom, and notes attributes. `SeatCategory` carries display metadata, accessibility classification, and an optional price adjustment.                                                                                                                                                                                                                                                                       |
| Schedule and inventory    | `Showtime` references exactly one movie or event, an auditorium, and a specific `LayoutVersion`. `ShowtimeSeat` has composite primary key `(showtimeId, seatId)`, its own availability state and price snapshot, and foreign keys requiring its seat and showtime to use the same auditorium layout version. Availability is therefore showtime-specific.                                                                                                                                                                                                                                                                                         |
| Booking and payment       | `SeatHold` has an owner, showtime, unique idempotency key, expiry, and lifecycle status; `ShowtimeSeat.holdId` identifies the active hold. `Booking` snapshots subtotal, discount, optional service fee, tax, total and currency; each active `BookingItem` references one showtime-seat. A partial unique index prevents duplicate active items while preserving cancelled history. `Ticket` is one per booking item and records revocation and first admission. `Payment` and `Refund` hold provider IDs, lifecycle status, amounts, and idempotency keys. `PaymentWebhookEvent` records provider event IDs uniquely for retry-safe processing. |
| Account preferences       | `UserPreference` stores preferred city, formats and email-update preference; `UserPreferenceGenre` joins a preference to catalog genres. Clerk remains the identity provider; `userId` references the internal PostgreSQL user.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Email delivery            | `Notification` is the transactional email outbox with a unique nullable `dedupeKey`, delivery status, attempts and last safe error. Email sending is independent from payment commit.                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Concessions and offers    | A cinema offers `FoodItem`s. `FoodOrder` belongs to a user/cinema and can optionally attach to a showtime and booking; `FoodOrderItem` snapshots item name and price. `Coupon` represents fixed-amount or percentage discounts.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Engagement and operations | `Review` is unique per user/movie and constrained to 1–5 stars. `Favourite` targets exactly one movie or event, with partial unique indexes to prevent duplicate targets. `Notification` stores user messages and optional JSON payload. `AuditLog` stores actor, action, target, request ID, and sanitized JSON metadata.                                                                                                                                                                                                                                                                                                                        |

Clerk user IDs are never inferred from email addresses. The nullable unique column permits existing seeded/local users to remain intact. The append-only webhook event ledger makes retries idempotent and preserves deletion tombstones. Role changes are restricted to server-side operator/admin procedures. Legacy Auth.js-compatible models and token columns have no application imports or runtime use; they are retained because dropping tables/columns could destroy data in existing deployments. New code must not read or write them. A cleanup migration needs separate review and approval. The local inspection found no rows at implementation time, which does not establish production emptiness.

`SeatHold.sessionToken` currently exists only for backward-compatible schema preservation. New holds require Clerk authentication and persist the internal `userId`; the legacy token route is unused.

## Phase 5 catalog and showtime boundary

Migration `20261217210000_realtime_booking_holds` adds nullable `Booking.paymentExpiresAt` and an index on `(status, paymentExpiresAt)` for expiry scans. It is additive.

Migration `20261217143000_movie_cinema_discovery` adds nullable movie TMDB score/count, nullable custom-format labels, the `CinemaFacilityType` and additional format enum values, and `CinemaFacility`. All changes are additive. The seed creates facilities and updates one demo release date to provide a coming-soon fixture.

TMDB is accessed only from `src/server/services/tmdb.ts` using the server-only `TMDB_API_KEY` read-access token. `src/server/services/tmdb-sync.ts` maps metadata, credits, poster/backdrop URLs, and certification into Prisma catalog rows by `tmdbId`. It does not create or update `Cinema`, `Auditorium`, `Showtime`, or `ShowtimeSeat` records. On missing credentials or provider failure, pages query seeded/local catalog content and display a fallback notice. Provider scores are shown separately from the aggregate of local user reviews.

`TheatreListing` and `ExternalShowtime` hold source-linked, dated read-only imported schedules. They intentionally contain no auditorium/layout, amount/currency, seat inventory, or booking relation. The importer upserts theatres by `(cityId, slug)` and imported showtimes by deterministic `sourceKey`, stores the source URL and dataset/show date, links `Movie` only after a verified TMDB ID match, and converts local show times using `City.timezone`. Customer queries only return rows with `startsAt >= now`; past rows remain stored for dataset traceability. Run `npm run db:import:showtimes` to re-import `data/datasets/cinema-showtimes-2026-12-18.json` idempotently. The provided rows lacking TMDB IDs also lack release years and are not auto-linked.

Cinema showtimes come only from local `Showtime` rows joined to `Movie`, `Auditorium`, `Cinema`, and `City`. The selected calendar-day bounds are calculated with the cinema's IANA timezone. Ticket amounts remain integer minor units and include a three-letter currency. A movie that appears in TMDB search without a matching local `Showtime` is discoverable but is never presented as bookable. `/booking?showtimeId=...` reads the referenced published `LayoutVersion`, its row/aisle/seat geometry, and its `ShowtimeSeat` status and per-seat price. `GET /api/showtimes/[showtimeId]/seats` provides uncached current inventory; `POST` validates a unique list of seat IDs against that inventory and returns the server-computed subtotal. No inventory state is modified and no `SeatHold` is created by selection or rechecking. A successful check is a point-in-time availability response, not a reservation. Phase 6 needs no database migration because the Phase 2 schema already contains this layout and inventory model.

## Integrity and transaction design

### Auditorium versioning

Layout versions are append-only snapshots by application convention. Publishing a new geometry means creating a new `LayoutVersion`; showtimes already referencing the prior version keep their original seat IDs and coordinates. Composite foreign keys on `Showtime`, `Seat`, and `ShowtimeSeat` prevent an inventory row from combining a showtime, seat, and auditorium from different versions.

### Seat availability and concurrent checkout

There is exactly one inventory row per `(showtimeId, seatId)`. The hold service locks requested inventory rows in sorted order with `SELECT … FOR UPDATE`, releases any expired prior hold, checks current availability, creates the owned hold, and marks the requested rows `HELD` in one serializable PostgreSQL transaction. PostgreSQL row locks and state are authoritative; Socket.IO and Redis notify other clients but cannot grant a seat.

`SeatHold.idempotencyKey` is unique and namespaced with the internal user ID. Pending booking preparation rechecks hold ownership, status, expiry, and current database prices under locks before recording items. `paymentExpiresAt` uses the hold expiry. Expiry and explicit release remove pending booking items before making their seats available again, so the historical booking-item uniqueness key does not block a later sale. Phase 12 adds payment capture and the confirmed-seat transition described below.

### Database-level checks and indexes

Prisma models express foreign keys, unique keys, and query indexes. The initial SQL migration also adds checks for positive auditorium dimensions and aisle widths; valid screen geometry; one venue owner per auditorium; positive seat numbers; valid showtime/event time windows and exactly one movie/event target; nonnegative inventory and booking prices; held-status/hold-ID consistency; hold ownership and expiry; booking arithmetic; refund amounts; food quantities; coupon shape and validity; review rating range; and exactly one favourite target. It adds partial unique indexes for movie and event favourites because SQL nullable unique constraints alone would allow duplicate targets.

Indexes cover city/cinema browse, movie release and title, cast/crew lookups, auditorium formats, published layout versions, showtime schedule/status, showtime-seat status, hold expiry scans, user booking history, provider references, coupon windows, notifications, and audit target/time.

## Deterministic demo seed

`prisma/seed.ts` uses explicit IDs and upserts; running it again does not duplicate records or delete existing rows. It creates:

- 3 cities: Singapore, Mumbai, and Bengaluru.
- 3 synthetic demo movies, 4 languages, 4 genres, and demo cast/crew credits.
- 3 cinemas plus one event venue.
- 5 auditoriums across standard, immersive-audio, premium large-format, panoramic, and event formats; flat, curved, and panoramic screen geometries.
- 5 published layout versions, 276 positioned seats, accessible/companion placements, aisle paths, and category metadata.
- 7 movie/event showtimes and 398 showtime-seat inventory rows with currency-specific minor-unit prices.
- Cinema-local concession menus for popcorn, drinks, snacks, and combos in each cinema's currency.
- Sample user, review, favourite, coupon, notification, and seed audit record.

All schedule rows are marked as demo fixtures. No external API credentials are needed.

## Phase 11 hold and realtime boundary

`POST /api/showtimes/[showtimeId]/holds` claims up to ten seats using a Clerk-linked internal user and unique idempotency key. `GET` on the same route returns the signed-in user's active hold. `DELETE /api/seat-holds/[holdId]` releases only that owner's hold. `POST /api/seat-holds/[holdId]/confirm` prepares a pending-payment booking at server-calculated prices; it does not capture payment.

Redis TTL keys and Pub/Sub carry cache expiry and invalidation only. PostgreSQL hold and inventory rows remain the source of truth. The dedicated Socket.IO server verifies Clerk session tokens and active local-user status. Clients refetch seat state after joining/reconnecting and after an invalidation event. A Redis outage can delay the display update but cannot change availability.

## Phase 12 checkout and payment boundary

Migration `20261218100000_checkout_payments` adds booking fee/tax snapshots, the `AWAITING_PAYMENT` concession state, and the unique payment webhook event ledger. Booking arithmetic enforces `total = subtotal - discount + serviceFee + tax`; amounts remain integer minor units. Server quote/order services re-read held seats, menu items, coupon activity and redemption capacity before creating a payment attempt. Coupon redemptions are reserved transactionally and released on failure or expiry.

Razorpay order creation and refund calls use server-only credentials, accept test-mode keys only, and check provider amount/currency against the stored payment. Client completion is not trusted: verification checks HMAC and fetches payment status from Razorpay; webhook callbacks independently verify the raw request body and event ID. Capture finalization locks seats and atomically books inventory, confirms the booking, issues ticket codes and places concessions. Ticket QR secrets are hashed before storage. Expired captures remain unbooked and create a unique pending refund for reconciliation; admin retries submit the same provider receipt. With credentials absent, the labelled DEMO provider transitions records for local testing but never moves money. No raw card or bank credentials are stored.

Phase 13 adds `Ticket.admittedAt`, `Ticket.admittedByUserId`, and `revokedAt` for first admission and cancellation. A signed token is generated from an opaque random ticket ID and stable server-only `TICKET_QR_SECRET`; only its SHA-256 hash is stored. Admission validation is an admin-only transactional row lock, so a ticket cannot be admitted twice. Booking cancellation retains booking/item history and uses `BookingItem.isActive` plus a partial unique index to permit re-sale after eligible cancellation. Preferences are normalized in `UserPreference` and `UserPreferenceGenre`.

## Local commands

```sh
cp .env.example .env       # if you have not already created it
# Set POSTGRES_PASSWORD and matching DATABASE_URL in .env
docker compose up -d
npm run db:setup           # migrate, generate, seed, then verify counts
npm run test:db            # PostgreSQL integration checks
npm run test:concurrency   # competing hold and idempotency checks
npm run realtime           # run in a second terminal beside npm run dev
npx prisma migrate status  # inspect migration state
```

Prisma 7 does not implicitly generate the client or run seed scripts from `migrate dev`; the project scripts invoke those steps explicitly. For production, use `npm run db:deploy` to apply committed migrations; do not run a development reset against persistent data.

`npm run db:verify` asserts expected fixture counts and that every showtime has one availability row for every enabled seat in its exact referenced layout version. `npm run test:db` also verifies the version relationship, duplicate inventory rejection, and integer minor-unit prices. These checks require the local/test database to be migrated and seeded.

## Phase 14 studio

Migration 20261218140000_builder adds nullable LayoutVersion.blueprint JSONB for reopening studio settings, doors and per-seat models. Saves write fresh versions, rows, aisle points and seat records transactionally. Studio seat IDs end in the blueprint array index. Booking reads normalized geometry and showtime inventory, with model and door metadata from that same version. See [Studio](STUDIO.md).

## Phase 15 platform data

- `EventOccurrence` is an event-specific general-admission session with venue, capacity, sold count, start/end time, and currency/minor-unit price. It intentionally has no auditorium or seat foreign key. Inventory allocation is a conditional PostgreSQL update in the transaction that creates the demo order and tickets.
- `EventTicketOrder` and `EventAdmissionTicket` are explicitly demo reservation records (`DEMO_CONFIRMED`), not payment-confirmed purchases. Assigned-seating events continue to use `Showtime` + `LayoutVersion` + `ShowtimeSeat` + booking/payment tables.
- `SupportCase` and `SupportMessage` store a Clerk-linked internal owner and case conversation. Customer queries/replies are constrained by `userId`; admin triage uses the local `ADMIN` role.
- `GiftVoucher` stores only SHA-256 code hash, last four characters, integer balance and currency. Raw voucher codes are not persisted. Issuance is demo-only without payment or redemption.
- Event venue auditoriums may use the shared builder and auditorium schema for assigned seats. GA occurrences remain independent from cinema geometry.

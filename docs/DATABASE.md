# Database Architecture

## Status

Implemented through Phase 5. The PostgreSQL schema lives in `prisma/schema.prisma`; `prisma/migrations/` contains reviewed SQL; the repeatable local seed is `prisma/seed.ts`. Phase 4 adds Clerk identity synchronization and role/status state. Phase 5 adds TMDB metadata fields, configurable screening formats, cinema facilities, local cinema schedules, reviews, and favourites. Seat selection and booking workflows remain unimplemented.

## Technology and conventions

- PostgreSQL 16 is the source of truth. Redis is not used for inventory ownership.
- Prisma ORM 7.10.1 uses the PostgreSQL driver adapter (`@prisma/adapter-pg`) and `pg`.
- `prisma.config.ts` loads `.env`, points to the schema and migration directory, and configures the explicit Prisma 7 seed command.
- Primary IDs are opaque strings generated with `cuid()` in application writes. Seed rows use stable explicit IDs for repeatability.
- Timestamps are stored at millisecond precision; application values are UTC instants. City, cinema, and event-venue rows retain IANA timezone IDs for local display.
- All monetary amounts use signed `BIGINT` integer minor units plus an ISO 4217 currency code (`CHAR(3)`). Convert `BigInt` to a decimal string at JSON boundaries.
- Movie and event metadata includes source markers. Seeded titles, performers, showtimes, reviews, and coupon are synthetic local fixtures, not live TMDB data or offers. TMDB metadata is optional and syncs into the movie catalog; showtimes and inventory are always CineView-managed records.

## Model groups and relationships

| Domain                    | Models and relationships                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity                  | `User` has a unique nullable `clerkUserId`, profile fields, verified email timestamp, `CUSTOMER`/`ADMIN` role, `ACTIVE`/`DEACTIVATED` status, event timestamps, and soft deletion timestamp. `ClerkWebhookEvent` records processed event IDs and per-user event order. The schema still contains deprecated Auth.js-compatible `Account`, `Session`, and `VerificationToken` tables as data-preservation remnants. No runtime code uses them for authentication. `Session` and `SeatHold.sessionToken` are legacy schema links only; new seat holds must use a Clerk-linked `User`. |
| Geography and cinema      | `City` has `Cinema` and `EventVenue` records. A `Cinema` has `Auditorium` halls, concession `FoodItem`s, and typed `CinemaFacility` rows unique per cinema/facility. `Auditorium` and `Showtime` carry a configurable projection format; `OTHER` may carry a display label. An `EventVenue` also has halls, allowing events to use the same seat inventory model. An auditorium must belong to exactly one cinema or event venue.                                                                                                                                                   |
| Catalog                   | `Movie` relates to `Genre` through `MovieGenre`, to audio `Language`s through `MovieLanguage`, to an original language, to `Cast` through `MovieCast`, and to `Crew` through `MovieCrew`. TMDB ID is optional and unique. `tmdbVoteAverage` and `tmdbVoteCount` distinguish provider ratings from CineView `Review` rows. Poster/backdrop paths and certification/runtime are metadata fields.                                                                                                                                                                                      |
| Auditorium geometry       | `Auditorium` owns named `AuditoriumLayout`s. Each layout has numbered `LayoutVersion`s with dimensions, screen type/geometry, and publication state. A version owns `LayoutRow`s, `LayoutAisle`s and ordered `LayoutAislePoint`s, and `Seat`s.                                                                                                                                                                                                                                                                                                                                      |
| Seat definition           | Each `Seat` has a stable unique ID and layout version; row ID/label; positive seat number and unique code; X/Y/Z position in metres; X/Y/Z rotation in degrees; category; enabled state; and wheelchair, transfer, companion, extra-legroom, and notes attributes. `SeatCategory` carries display metadata, accessibility classification, and an optional price adjustment.                                                                                                                                                                                                         |
| Schedule and inventory    | `Showtime` references exactly one movie or event, an auditorium, and a specific `LayoutVersion`. `ShowtimeSeat` has composite primary key `(showtimeId, seatId)`, its own availability state and price snapshot, and foreign keys requiring its seat and showtime to use the same auditorium layout version. Availability is therefore showtime-specific.                                                                                                                                                                                                                           |
| Booking and payment       | `SeatHold` has an owner, showtime, unique idempotency key, expiry, and lifecycle status; `ShowtimeSeat.holdId` identifies the active hold. `Booking` snapshots totals and currency; each `BookingItem` references one showtime-seat and may be booked only once. `Ticket` is one per booking item. `Payment` and `Refund` hold provider IDs, lifecycle status, amounts, and idempotency keys.                                                                                                                                                                                       |
| Concessions and offers    | A cinema offers `FoodItem`s. `FoodOrder` belongs to a user/cinema and can optionally attach to a showtime and booking; `FoodOrderItem` snapshots item name and price. `Coupon` represents fixed-amount or percentage discounts.                                                                                                                                                                                                                                                                                                                                                     |
| Engagement and operations | `Review` is unique per user/movie and constrained to 1–5 stars. `Favourite` targets exactly one movie or event, with partial unique indexes to prevent duplicate targets. `Notification` stores user messages and optional JSON payload. `AuditLog` stores actor, action, target, request ID, and sanitized JSON metadata.                                                                                                                                                                                                                                                          |

Clerk user IDs are never inferred from email addresses. The nullable unique column permits existing seeded/local users to remain intact. The append-only webhook event ledger makes retries idempotent and preserves deletion tombstones. Role changes are restricted to server-side operator/admin procedures. Legacy Auth.js-compatible models and token columns have no application imports or runtime use; they are retained because dropping tables/columns could destroy data in existing deployments. New code must not read or write them. A cleanup migration needs separate review and approval. The local inspection found no rows at implementation time, which does not establish production emptiness.

`SeatHold.sessionToken` currently exists only for backward-compatible schema preservation. The future seat-inventory phase must require Clerk authentication before creating a hold and persist its internal `userId`; it must not use this legacy token route. Remove the legacy relation only through an explicitly reviewed migration that checks deployed data and preserves any required seat-hold records.

## Phase 5 catalog and showtime boundary

Migration `20261217143000_movie_cinema_discovery` adds nullable movie TMDB score/count, nullable custom-format labels, the `CinemaFacilityType` and additional format enum values, and `CinemaFacility`. All changes are additive. The seed creates facilities and updates one demo release date to provide a coming-soon fixture.

TMDB is accessed only from `src/server/services/tmdb.ts` using the server-only `TMDB_API_KEY` read-access token. `src/server/services/tmdb-sync.ts` maps metadata, credits, poster/backdrop URLs, and certification into Prisma catalog rows by `tmdbId`. It does not create or update `Cinema`, `Auditorium`, `Showtime`, or `ShowtimeSeat` records. On missing credentials or provider failure, pages query seeded/local catalog content and display a fallback notice. Provider scores are shown separately from the aggregate of local user reviews.

Cinema showtimes come only from local `Showtime` rows joined to `Movie`, `Auditorium`, `Cinema`, and `City`. The selected calendar-day bounds are calculated with the cinema's IANA timezone. Ticket amounts remain integer minor units and include a three-letter currency. A movie that appears in TMDB search without a matching local `Showtime` is discoverable but is never presented as bookable. `/booking?showtimeId=...` validates and displays a local scheduled showtime preview; it does not hold a seat, create a booking, or process payment.

## Integrity and transaction design

### Auditorium versioning

Layout versions are append-only snapshots by application convention. Publishing a new geometry means creating a new `LayoutVersion`; showtimes already referencing the prior version keep their original seat IDs and coordinates. Composite foreign keys on `Showtime`, `Seat`, and `ShowtimeSeat` prevent an inventory row from combining a showtime, seat, and auditorium from different versions.

### Seat availability and concurrent checkout

There is exactly one inventory row per `(showtimeId, seatId)`. A future booking service should claim seats in a PostgreSQL transaction by conditionally updating rows that are still available (or whose prior hold has expired), and require every requested row to be claimed. If any claim fails, roll back the whole group. PostgreSQL row locking/conditional updates are authoritative; Socket.IO and Redis can notify other clients but cannot grant a seat.

`SeatHold.idempotencyKey` is unique. A booking item is unique for a showtime-seat, and the composite foreign key ensures it references that inventory row. Convert holds to confirmed bookings atomically with the payment state transition. Expiry workers must only release rows still owned by the expiring hold. Those service operations are not implemented in this phase.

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
- Sample user, review, favourite, coupon, notification, and seed audit record.

All schedule rows are marked as demo fixtures. No external API credentials are needed.

## Local commands

```sh
cp .env.example .env       # if you have not already created it
# Set POSTGRES_PASSWORD and matching DATABASE_URL in .env
docker compose up -d
npm run db:setup           # migrate, generate, seed, then verify counts
npm run test:db            # PostgreSQL integration checks
npx prisma migrate status  # inspect migration state
```

Prisma 7 does not implicitly generate the client or run seed scripts from `migrate dev`; the project scripts invoke those steps explicitly. For production, use `npm run db:deploy` to apply committed migrations; do not run a development reset against persistent data.

`npm run db:verify` asserts expected fixture counts and that every showtime has one availability row for every enabled seat in its exact referenced layout version. `npm run test:db` also verifies the version relationship, duplicate inventory rejection, and integer minor-unit prices. These checks require the local/test database to be migrated and seeded.

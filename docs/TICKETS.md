# Tickets and user dashboard

## Ticket lifecycle

Tickets are issued in the same PostgreSQL transaction that marks a verified payment and booking confirmed. Each booking item has one ticket with a random 128-bit ID and a separate human-readable code. The QR payload is an HMAC-signed token derived from that ticket ID and the server-only `TICKET_QR_SECRET`; PostgreSQL stores only the token's SHA-256 hash. The raw token is generated for the owner when displaying or downloading a ticket and is never returned by public catalog routes.

Keep `TICKET_QR_SECRET` stable across deployments. Replacing it invalidates previously saved QR images and PDFs because the original raw token cannot be recovered from its hash. If rotation is required, plan an attended-ticket reissue and notify customers.

`POST /api/admin/tickets/validate` requires a signed-in Clerk user whose application role is `ADMIN`. It locks the ticket row, verifies token signature and stored hash, checks booking and cancellation status, and records admission time and administrator in a transaction. A second scan returns HTTP 409. There is no public validation endpoint and no scanner UI in this phase.

## Customer pages

- `/booking/confirmation` shows the confirmed booking and links to individual tickets.
- `/tickets/[ticketId]` is ownership checked and supports browser printing and a private PDF download.
- `/bookings` groups future confirmed bookings and previous, cancelled, expired, or completed bookings.
- `/bookings/[bookingId]` shows seats, food, payment/refund state, tickets, and available account actions.
- `/favourites` remains the existing Clerk-protected favourite list.
- `/preferences` saves city, genre, projection-format and transactional email preferences to PostgreSQL.

PDFs are generated on demand with `pdf-lib` and `qrcode`; TMDB poster artwork is embedded only from the approved TMDB image host. A missing/unavailable poster does not block a ticket. Ticket HTML has print styles.

## Confirmation email

Payment finalization creates a deduplicated email outbox record. If `RESEND_API_KEY` and `RESEND_FROM` are configured, CineView sends a booking confirmation through Resend after the database transaction commits. Delivery status and attempts are stored independently of payment state. If the provider is unconfigured or unavailable, the booking remains confirmed and the email is labelled pending or failed; the owner can retry from booking details. Configure a verified sender and an absolute `NEXT_PUBLIC_APP_URL` before enabling delivery.

## Cancellation and refunds

`BOOKING_CANCEL_CUTOFF_MINUTES` defaults to 120. A confirmed booking can be cancelled before that cutoff for a full refund of its captured payment. The server rechecks ownership, cutoff, status, and inventory in a serializable transaction, revokes tickets, marks items inactive, releases seats, cancels concessions, and creates an idempotent refund. Cancelled `BookingItem` rows remain for history; a PostgreSQL partial unique index allows only one active item per showtime-seat. Razorpay refunds may remain pending until provider confirmation/reconciliation. The demo adapter's processed refund is only a local state transition and moves no money.

## Environment and validation

Set a random, server-only QR signing key (`openssl rand -hex 32`) as `TICKET_QR_SECRET`. Set Resend variables only when a verified sender is configured. Never place QR tokens, Clerk tokens, payment credentials, or secrets in logs. Automated tests cover token tampering, ticket ownership, PDF generation, admin validation, and duplicate scans; live email and Clerk account behavior require configured provider accounts.

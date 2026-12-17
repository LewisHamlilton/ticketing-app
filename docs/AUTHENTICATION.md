# Authentication and user management

Clerk is CineView's permanent and exclusive authentication provider. CineView keeps a local `User` row for relational ownership of bookings, reviews, favourites, payments, tickets, and audit records. Clerk owns credentials, sessions, email verification, recovery, OAuth, and MFA; PostgreSQL owns CineView roles and application data. These rules apply to every phase and supersede conflicting historical roadmap instructions; see [AGENTS.md](../AGENTS.md).

## Local setup

1. Rotate any Clerk secret that has been pasted into chat, a ticket, or another shared surface. Do not reuse that value.
2. Create a development instance in Clerk. Enable email/password and email verification code for OTP verification and recovery. Enable Google in Clerk's social connection settings if desired; configure its OAuth credentials in Clerk's dashboard. Configure MFA there when available for the selected Clerk plan, and enable account deletion if customers should be able to delete from account settings.
3. Copy `.env.example` to `.env` for Docker/PostgreSQL settings. Put the fresh Clerk publishable and secret keys in the ignored `.env.local` file. Add the webhook signing secret there only after creating the webhook endpoint in Clerk. Never commit `.env.local`.
4. Apply the additive database migration with `npm run db:deploy` and generate the Prisma client with `npm run db:generate`.
5. Run the app with `npm run dev`. `/sign-in`, `/sign-up`, and `/profile` use Clerk-hosted components styled to match CineView. If Clerk keys are absent, public discovery stays available and auth routes explain the setup requirement; protected routes redirect to `/auth-unavailable` and `/api/me` returns 503.

## Clerk webhook

Expose the local app with `ngrok http 3000`, then register `https://<your-ngrok-host>/api/webhooks/clerk` in the Clerk development instance. Subscribe to `user.created`, `user.updated`, and `user.deleted`; store the generated signing secret as `CLERK_WEBHOOK_SIGNING_SECRET` in `.env.local`. Clerk signature verification is performed before parsing or writing event data. The handler deduplicates by the signed event ID and supports retry delivery.

Webhook delivery can be retried or arrive out of order. Event IDs are recorded transactionally with account changes. User timestamps reject stale profile updates. Deletion writes a durable event tombstone, deactivates and anonymizes the local identity fields, and preserves the internal user ID and booking/payment history. A later delayed create/update event cannot restore a deleted identity. No full webhook payload or secret is logged.

## Identity and authorization

- Clerk user IDs are stored in a unique nullable `User.clerkUserId` field. Existing demo users and relational IDs are preserved; no account is automatically joined by matching an email address.
- A first authenticated request can provision the local row only from Clerk's verified primary email. An email collision fails closed and requires deliberate support handling.
- `CUSTOMER` is the database default. `ADMIN` comes only from trusted server-side provisioning. Never grant it from form data, Clerk public metadata, or client claims.
- Use `requireAuth`, `requireAdmin`, `requireBookingOwner`, or `requireTicketOwner` near every protected page or resource query. `proxy.ts` initializes Clerk middleware but does not replace server-side authorization.
- Require an authenticated local user before a seat hold, booking confirmation, checkout, booking history, ticket download, review submission, or favourite change. Phase 5 review and favourite Server Actions call `requireAuth()` and write using the internal `User.id`; later phases must use these rules and must not use legacy session-token ownership.
- `/api/me` returns only the current local account's minimum profile data and is uncached. Other API routes must apply authorization at the resource boundary as they are implemented.
- Sign-in redirects are restricted to same-site absolute paths to prevent open redirects.
- Admin pages, APIs, and Server Actions must call server-side role helpers. Do not trust user IDs or roles supplied by a browser.
- Future Socket.IO handshakes must verify Clerk session tokens on the server and derive identity from the verified token. Do not accept a client-supplied user ID.
- Clerk and payment webhook signature verification are service-to-service checks and must not require a user session.

Clerk's `UserProfile` is for account management. CineView-owned pages remain responsible for booking history, tickets, favourites, and cinema preferences.

## Compatibility audit and legacy schema

The project has no Auth.js/NextAuth package, runtime import, or configuration. Prisma still describes deprecated Auth.js-compatible `Account`, `Session`, and `VerificationToken` models, including legacy token columns, plus `SeatHold.sessionToken`. No application authentication code reads or writes these models. They remain in the schema to avoid destructive table/column removal against databases whose contents are unknown. Do not use them for Clerk sessions, OAuth tokens, authentication, or new seat holds. New holds must be owned by the local user resolved from Clerk. A later removal requires a separately reviewed migration plan and approval.

## Operator admin provisioning

After that person has signed in and their local account is synchronized, grant the role with `CLERK_USER_ID=<verified Clerk user ID> npm run admin:grant`. The script changes the database role and records an audit entry. Remove the role by updating it through a controlled database operation and recording an audit entry. Never expose admin assignment in user-facing profile settings.

## Verification limits

Unit tests validate redirect filtering and webhook profile normalization without credentials. Database integration tests cover local account creation, role defaults, stale events, and deletion tombstones. Run `npm run test:e2e` after adding fresh Clerk development keys; it uses Clerk's supported Playwright testing token setup and checks signed-out route protection and `/api/me`. Successful registration/login, Google OAuth, verification code delivery, password reset, MFA, administrator session behavior, mobile auth rendering, and actual webhook signature delivery require a configured Clerk development instance and dashboard settings. The app intentionally does not substitute a fake local login for those integrations.

## Production deployment

Configure the Clerk production instance's publishable key, secret key, allowed origins, sign-in/sign-up routes, and redirect URLs in the deployment secret store. Configure Google OAuth with production callback URLs in both Google Cloud and Clerk when enabled. Register `/api/webhooks/clerk` with the production signing secret and the three user events. Do not require a Clerk user session for the Clerk webhook or future payment-provider webhooks; authenticate each with its provider signature. Keep the secret values server-side and rotate them through the provider dashboard and deployment secret store.

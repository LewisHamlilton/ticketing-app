# CineView 3D Development Rules

These rules apply to all work in this repository.

1. Work incrementally, one approved phase at a time.
2. Inspect existing files before making changes.
3. Do not unnecessarily rewrite working code.
4. Use modular, reusable, strongly typed components.
5. Choose mutually compatible stable dependency versions and record the choices.
6. Never hardcode API keys or secrets.
7. Maintain `.env.example` and clear setup instructions.
8. Include loading, error, and empty states.
9. Support desktop, tablet, and mobile browsers.
10. Follow accessibility and security best practices.
11. Never present fake functionality as real; label demos and unavailable integrations clearly.
12. Use seeded demo data when external credentials are missing.
13. Keep the 2D and 3D seat maps synchronized.
14. Treat the backend as the authority for seat availability.
15. Run lint, type checking, tests, and production builds when the approved phase calls for them.
16. Do not proceed to another phase without the user's approval.
17. Do not commit secrets or unrelated user changes.
18. Ask before destructive database or filesystem operations.

## Mandatory Clerk Authentication Rules

These rules apply to every current and future phase and supersede any conflicting authentication directions elsewhere in the original roadmap.

1. Use Clerk for authentication, identity management, sessions, login, registration, and password recovery.
2. Never install or reintroduce Auth.js or NextAuth.
3. Use Clerk's official server-side authentication helpers.
4. Use PostgreSQL and Prisma for application-specific user data, roles, bookings, payments, tickets, favourites, and reviews.
5. Link Clerk identities to internal database users through a unique `clerkUserId`.
6. Preserve internal database user IDs and relationships.
7. Use PostgreSQL as the source of truth for `CUSTOMER` and `ADMIN` application roles.
8. Reuse centralized authentication and authorization helpers: `getCurrentUser()`, `requireAuth()`, `requireAdmin()`, and `requireBookingOwner()`.
9. Require verified authentication before acquiring seat holds, confirming bookings, processing customer checkout, accessing booking history, downloading tickets, submitting reviews, or managing favourites.
10. Authenticate Socket.IO connections with verified Clerk session tokens. Never trust client-supplied user IDs.
11. Use Clerk `UserProfile` for account management. Use custom application pages for booking history, tickets, favourites, and cinema preferences.
12. Protect admin pages, API endpoints, and Server Actions with server-side role verification.
13. Use Clerk-compatible testing utilities for authentication tests.
14. Keep Clerk webhook and payment webhook signature verification independent of user authentication.
15. If future instructions reference Auth.js, NextAuth, custom password hashing, or custom session management, adapt them to Clerk automatically.
16. Follow the installed Clerk SDK version and its official documentation.
17. Never expose secret keys or authentication tokens.
18. Preserve all existing working functionality.

Never store Clerk session tokens, passwords, password hashes, verification codes, password-reset tokens, or newly issued OAuth tokens in CineView tables. Legacy Auth.js-compatible schema remnants are not an authentication implementation and must not be used by new code; removing them requires a separately reviewed, data-safe migration.

## 3D Auditorium Requirements

- Build auditorium geometry from typed, data-driven configuration.
- Support configurable seat positions and row elevations.
- Support flat, curved, and panoramic screens.
- Allow interactive seat selection, orbit, zoom, and pan.
- Provide a first-person preview from selected seats.
- Include format-specific auditorium presets.
- Provide an accessible 2D seat-map fallback with equivalent actions and state.
- Offer geometry-based seat recommendations and explain the ranking inputs.
- Optimize rendering for ordinary devices, with a graceful reduced-capability path.

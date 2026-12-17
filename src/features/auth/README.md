# Authentication

Phase 4 uses Clerk as CineView's only authentication provider. Clerk manages credentials, sessions, verification, OAuth, password reset, and account security. `src/server/auth/` maps authenticated Clerk IDs to local users and provides server-side role and ownership checks. See [Authentication setup](../../../docs/AUTHENTICATION.md) for configuration and operations.

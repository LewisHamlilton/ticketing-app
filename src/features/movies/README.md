# Movie discovery

Phase 5 movie catalog and detail functionality lives here. `lib/data.ts` queries local Prisma records and syncs optional metadata through the server-only TMDB adapter under `src/server/services/`. TMDB data is limited to movie metadata; showtime schedules and prices always come from CineView's own PostgreSQL rows. Missing TMDB credentials or provider errors preserve seeded/local content and surface a notice.

Movie review and favourite writes are Server Actions in `actions.ts`. They require the centralized Clerk `requireAuth()` helper and use the internal user ID. Keep provider ratings distinct from local review aggregates. Routes are in `src/app/movies/`; cinema directory/showtime queries are in `src/features/cinemas/`.

# Movie discovery

Phase 5 movie catalog and detail functionality lives here. `lib/data.ts` queries local Prisma records and syncs optional metadata through the server-only TMDB adapter under `src/server/services/`. The homepage uses regional TMDB now-playing/upcoming/popular lists when available (Singapore first; India is tried if Singapore has no now-playing titles) and keeps seeded/local content as a visibly identified fallback. TMDB data is limited to movie metadata; showtime schedules and prices always come from CineView's own PostgreSQL rows. A live TMDB title without a local showtime is discoverable but not bookable.

Movie review and favourite writes are Server Actions in `actions.ts`. They require the centralized Clerk `requireAuth()` helper and use the internal user ID. Keep provider ratings distinct from local review aggregates. Routes are in `src/app/movies/`; cinema directory/showtime queries are in `src/features/cinemas/`.

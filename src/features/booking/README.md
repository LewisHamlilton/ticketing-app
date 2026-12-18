# Booking

Phase 6 reads the published auditorium layout and showtime-specific seat inventory through `src/server/services/seat-map.ts` and `/api/showtimes/[showtimeId]/seats`. The 2D map is rendered by `components/seat-map-canvas.tsx`; `SeatBookingExperience` reads and writes the showtime-scoped Zustand store in `store/`.

Selection and server rechecking are not holds. The endpoint never mutates inventory, creates a booking, or guarantees availability after its response. Future hold operations must use Clerk `requireAuth()`, resolve the internal user ID, validate price/status in PostgreSQL, and atomically update the selected `ShowtimeSeat` rows. The 3D auditorium must use the same selected seat IDs and store actions.

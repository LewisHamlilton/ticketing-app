# Client state

The Phase 6 booking selection uses a scoped Zustand vanilla store in `src/features/booking/store/`. It stores stable selected seat IDs and the latest availability snapshot. Treat status and price as server-owned; reconcile after availability responses. Future 2D and 3D maps must share the same store instance for a showtime. Do not persist selections as reservations.

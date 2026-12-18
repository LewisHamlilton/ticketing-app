# Auditorium studio

The portal at `/admin` and each mutation check the active Clerk-linked user's PostgreSQL ADMIN role. The overview groups confirmed totals by currency and includes demo activity. Manage catalog entries, cinema locations, halls, category adjustments, concessions and percentage coupons in the corresponding tabs. Users allows changing another active linked account's role. Bookings applies the customer cancellation policy. Refunds retries pending provider refunds. Audit shows the latest 200 events.

1. In Auditoriums choose a cinema and enter a unique code, name and projection format. Add new opens Builder.
2. Select a starting preset. Dimensions are metres, slope is rise per metre, and screen arc is in degrees. X starts at the centre line and Z increases from the screen. Position aisles with comma-separated X coordinates. Set entrance and exit X on the rear and front walls.
3. Regenerate after changing row count, seats per row or spacing. This replaces manual placements. Select seats to edit coordinates, category and model. Place seat adds one at the next floor click. Seats renumber by X within each row. Undo and redo are local to this editing session. JSON transfers require matching category IDs.
4. Resolve validation messages and switch to Live 3D for the customer viewer. The editor supports 26 rows and 600 seats. The presets initialize the studio grid with the format dimensions and spacing. The studio supports straight parallel aisles and one front exit and rear entrance. Validation covers geometry, not local building compliance.
5. Save draft or publish. Both append immutable versions under the Studio layout. Reopen a saved version from the library to make a copy. Older seeded layouts without a blueprint remain schedulable. Only studio versions support reopening in the editor.
6. Schedule a published version in UTC. Duration uses movie runtime or 120 minutes. Concurrent scheduling locks the hall and checks overlaps. Enter prices in minor units. Each enabled seat receives its own price snapshot including category adjustment. Open the new seat map to book.

For development verification set STUDIO_TEST_USER_ID to a dedicated provisioned Clerk admin and run `npx playwright test admin.spec.ts --trace off` with demo payments enabled. This creates persistent local inventory and a no-charge booking.

# 3D Auditorium Engine Proposal

No renderer has been implemented. This proposal defines how a future viewer should share data and behavior with the accessible 2D booking path.

## Data-driven layout

Define a versioned, validated auditorium configuration rather than embedding seat positions in JSX. A typed configuration should describe:

- Coordinate convention, units, origin, forward direction, and aisle/group boundaries.
- Screen type and dimensions: flat, curved, or panoramic; curvature parameters where applicable.
- Rows with configurable elevation, depth, rake, curvature, and seat spacing.
- Individual seat identifiers, labels, positions, rotations, category, and selectable/accessibility properties.
- Preset/environment parameters for standard, premium, IMAX-style, Dolby-style, and event layouts, subject to venue data and licensing/branding constraints.
- Camera bounds, default framing, recommended-view regions, and optional occlusion geometry.

Preset names describe configuration templates; actual venue inventory and screen geometry must come from reviewed data. Do not imply measured sightline accuracy without calibrated source measurements.

## Shared interaction model

Use stable seat IDs and one renderer-independent selection/availability model. The 2D map and 3D meshes subscribe to the same state; neither renderer owns booking truth. Server responses reconcile availability. Distinguish available, selected, held by this user, unavailable, accessible, and premium states with color plus labels/patterns, not color alone.

Support pointer/touch selection, orbit, zoom, and pan with sensible bounds and reset controls. Selecting a seat can enter first-person preview from its configured eye point and heading; provide a clear return-to-map control. Do not allow camera controls to trap keyboard focus.

## Seat recommendations and view preview

Rank available seats from explicit geometry features: horizontal and vertical viewing angle, distance, screen coverage, row position, blocked sightline/occlusion, proximity preferences, and accessibility constraints. Allow preference weights to be configured and explain the main factors behind a recommendation. Never recommend unavailable seats. Mark uncalibrated occlusion/sightline results as estimates.

The first-person preview uses the same screen and auditorium configuration as the map. It should communicate that the image is a visualization, not a guarantee of the in-person view, where venue geometry or camera calibration is incomplete.

## Accessible 2D path

Provide an accessible 2D seat map and/or structured seat list with row labels, seat labels, live availability, selection controls, focus management, keyboard operation, and announced selection totals/errors. Phase 6 implements selection and availability rechecks; future authenticated hold/checkout actions must follow the same store. 3D is an enhancement and cannot be required to complete a booking. Test both paths against the same inventory responses.

## Rendering and performance

- Load the 3D bundle only on demand; keep catalog pages lightweight.
- Use instanced meshes or merged geometry for repeated seats, low-cost materials, bounded lighting/shadows, and frustum culling.
- Provide low/medium detail profiles, limit pixel ratio on high-density displays, and pause rendering when hidden or idle where practical.
- Handle WebGL absence/context loss, constrained devices, reduced motion, and user preference by offering 2D immediately.
- Measure bundle size, first interactive time, memory, and frame time on representative desktop, tablet, and mobile devices. Set numeric budgets after establishing a baseline in Phase 6.

## Validation criteria

- Configuration schema rejects duplicate IDs, invalid coordinates, and unsupported screen/preset parameters.
- 2D and 3D show identical seat selection and availability for the same data.
- Orbit, zoom, pan, reset, and first-person preview behave at touch and desktop sizes.
- A complete selection/hold flow is possible with keyboard and assistive technology through 2D.
- Performance degradation or WebGL failure leaves booking usable and communicates the fallback.

## Phase 7 implementation and browser baseline

Open `/dev/auditorium` under `npm run dev` to select a synthetic 100, 300, or 500-seat room. These fixtures exercise flat, curved, and panoramic screens respectively. The route returns 404 in production. The booking page instead uses the published layout and show's inventory returned by PostgreSQL.

`Auditorium3D` consumes the same serializable layout and seat IDs as the 2D view. Three.js maps each raycast instance index to the corresponding seat in its variant batch. Booking passes both views the same Zustand selection and validation callback. The engine supports optional room lighting and door placement. Booking uses dimension-derived entrance and exit markers because surveyed door locations are absent from the current layout schema. The overview uses cutaway walls, and the selected seat preview closes the room with full side walls and a ceiling.

Three.js 0.187.0, React Three Fiber 9.8.2, and Drei 10.7.9 are locked with npm. Chair parts merge into up to three instanced variants. Tiers, stairs, and aisle surfaces merge by material. The renderer uses demand frames, device pixel ratio capped at 1.5, procedural materials, and no shadow maps or downloaded textures. Seat identifiers appear on hover or tap and remain visible while selected. Reduced-motion preferences skip camera interpolation. WebGL initialization failures and context loss offer the existing keyboard-accessible 2D map with selection retained.

Measured in headless Playwright Chromium on the local Mac, using the renderer's first overview frame with no selected seats:

| Seats | Draw calls | Triangles |
| ----: | ---------: | --------: |
|   100 |         19 |     7,932 |
|   300 |         19 |    22,660 |
|   500 |         19 |    37,544 |

Run `npm run test:e2e:catalog -- auditorium` to reproduce the counters and exercise mesh selection and fallback. These are render workload counters. Sustained frame rate, GPU memory, and physical mobile performance have yet to be profiled.

## Phase 8 cinema format presets

Open `/dev/auditorium/presets` with the development server running. The gallery includes Standard Multiplex, IMAX style, IMAX Laser style, Dolby Cinema style, 4DX motion seating, MX4D style, ScreenX panoramic, VIP and Gold Class, Recliner, and Independent Custom Cinema. These are illustrative layouts. The gallery does not model venue specifications or brand certification.

Each entry in `src/features/auditorium/lib/format-presets.ts` defines room dimensions, front screen shape and position, seat width and spacing, seat orientation, aisle width, row spacing and rise, floor slope, seat model, lighting, and orbit distance limits. The floor slope contributes to row elevations in the tiered mesh. The panoramic preset adds two projection surfaces inside the side walls. Motion seats share platform geometry while retaining individual seat IDs. Wheelchair spaces and adjacent companion seats have separate categories in the front row.

Projection technology is descriptive metadata. The generator creates geometry and demo inventory independently of that metadata. It rejects invalid or duplicate seat coordinates, seats outside the room, aisle collisions, and overlapping seat footprints. Gallery inventory is local to the chosen layout and uses the same selection store and presenters as booking.

## Phase 9 first-person seat preview

Select a seat and choose **View from this seat** from the 2D booking map or 3D viewer. The 3D viewer also has a seat picker so visitors can inspect and compare views before selecting tickets. Previous and Next follow row and seat order. The second comparison pane renders the same scene from a separate seat camera and stacks below the first on narrow screens. Drag either view to look around. Fullscreen uses the browser's fullscreen control.

The camera starts from the world seat position, adds the seat surface height and configured eye height above it, then rotates the local eye offset with the seat orientation. If world height is absent, it uses row elevation. Default surface height is 0.49 m and default eye height above the seat is 0.69 m. The perspective camera defaults to a 55° vertical field of view. The overview and seat view transition smoothly, with an immediate move when reduced motion is enabled.

The reported distance is the straight line from the eye to the screen centre. Horizontal angle is the signed difference from the seat's forward heading. Vertical angle is the signed rise from the horizontal sightline. These values stay anchored to the neutral seating position when the user looks around. ScreenX maps left, centre and right slices of the same original, stationary projection pattern onto its three surfaces. Every view is a simulation of the authored geometry.

## Phase 10 explainable seat recommendations

The recommendation panel is available above both the accessible 2D seat map and the 3D viewer. It colors available seats with a cool-to-warm score heatmap. Selected seats retain their selection color. Choose one of nine modes, optionally add aisle or accessible preferences, inspect the leading seat's factors, and review up to four contiguous group options. “Find Best Seats” applies the highest ranked group. If seats are already selected, an explicit replacement prompt lets the customer keep or replace them.

Scores combine normalized distance suitability, horizontal and vertical viewing angles, screen angular coverage, a row-ahead obstruction heuristic, comfort category, relative ticket price, and stated preferences. Modes change factor weights. Large-format profiles use a farther target distance and lower preferred vertical angle, based on screen-to-room width ratio. The scoring configuration is editable in src/features/auditorium/lib/recommendations.ts.

Group search only considers available seats within one row. It splits runs at layout aisle locations and larger physical seat gaps. A wheelchair space is included in a suggested group only when a companion space is also in the group nearby. If there are too few adjacent seats, the panel says so and leaves individual selection available. This is a recommendation based on current inventory and cannot reserve seats.

Scoring limitations: seating preferences are inferred from seat and room geometry, not calibrated to clinical ergonomics or individual perception. Obstruction is an estimate using the closest seat in the row ahead. Current layout data has no measured eye points, seat backs, occupant heights, or verified venue sightline curves. Screen angular coverage uses screen width and eye-to-screen-centre distance. Price value is relative to the most expensive currently available seat. Aisle distances use authored aisle points. These values rank options for exploration and are not venue certification.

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

Provide a fully functional 2D seat map and/or structured seat list with row labels, seat labels, live availability, selection controls, focus management, keyboard operation, announced selection totals/errors, and the same hold/checkout actions. 3D is an enhancement and cannot be required to complete a booking. Test both paths against the same inventory responses.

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

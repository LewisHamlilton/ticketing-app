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

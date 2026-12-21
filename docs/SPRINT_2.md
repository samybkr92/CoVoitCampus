# Sprint 2 Report — CoVoitCampus

- **Sprint Scope**: Weeks 3–4 — Atomic Bookings, +25% Comfort Pricing, OSRM Routing & Maps, Tests, CI/CD & Production Hardening
- **Kanban Board**: https://github.com/users/samybkr92/projects/3

## 1. Sprint Objectives
- Implement end-to-end booking workflow (`request`, `accept`, `reject`, duplicate-safe `cancel`, and `cancel_ride` cascade) with atomic concurrency protection.
- Enforce backend **Front Seat Comfort (+25%)** `Decimal` arithmetic (`ROUND_HALF_UP`) and immutable fare snapshots on booking confirmation.
- Integrate Leaflet + OpenStreetMap route visualization, free OSRM road distance estimation (`route_cache` TTL cache + 4s timeout + fallback), and illustrative `prix_carburant.json` suggested fares.
- Expand unit/integration tests, add React `ErrorBoundary` + cold-start banner (`GET /health`), polish multi-device responsiveness (phone, tablet, laptop, desktop), and finalize deployment & documentation.

## 2. Work Breakdown (3-Member Team)
- **`Boubekeur Samy` (`@samybkr92` — Tech Lead, Front-End, UI/UX & Localization Lead)**: Refined DiarCare-aligned monochrome-pink workspace, 3D campus day-to-night progression, 139-point Algeria corridor map, static mobile hero view, animated `LogoSplash`, role-aware UX, and EN/FR localization.
- **`Aidi Oussama` (`@Rog-ge` — Core Back-End, Database & Security Lead)**: Atomic seat reservation service (`SELECT ... FOR UPDATE`), exact `Decimal` Front Seat Comfort (+25%) calculation, cancellation cascade rules, and `test_roles_integration.py`.
- **`Khaled Mohamed Redha` (`@DIDA-KH` — External APIs, DevOps, QA & Agile Lead)**: Leaflet/OSM visualization & OSRM caching/fallback service, unit + concurrent integration `pytest` suite, Dockerfiles & Render blueprint, Vercel/Neon production setup, and `README.md`/Kanban tracking.

## 3. Obstacles Encountered
- **External OSRM Latency & Offline Resilience**: Public `router.project-osrm.org` responses vary in latency and occasionally time out under load. To prevent ride publication failures, `routing_service.estimate_route` caches route geometry/distance in `route_cache` and returns a structured `fallback_used: true` response instead of an HTTP 500 error.
- **Small-Viewport 3D & Header Overflow**: Rendering a full-screen Three.js `.glb` road experience alongside dense navigation pills caused horizontal overflow and cramped hero cards on `360px`–`768px` devices; resolved via breakpoint-aware header pills (`lg:`), `min-w-0` grid constraints, and scrollable route panes.

## 4. Changement de Cap et Leçons Apprises
- **Changement de Cap**: Relying solely on remote Nominatim geocoding for every keystroke proved brittle and slow for Algerian municipality names. We added a curated local dataset (`backend/data/locations.json`) covering major university hubs and communes for instant offline-capable autocomplete, reserving remote Nominatim queries only as an optional fallback.
- **Leçons Apprises**: Decoupling pure domain logic (`pricing_service.py`, `schedule_service.py`, `booking_rules.py`) from SQLAlchemy session handling enables fast, deterministic `pytest` unit tests without mocks, while `ThreadPoolExecutor` concurrency tests verify that atomic SQL `UPDATE` guards prevent last-seat race conditions cleanly.

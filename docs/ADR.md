# Architecture Decision Record (ADR) — CoVoitCampus

This document records the key engineering decisions made for **CoVoitCampus**, covering data modeling & concurrency, external API integration & performance, and security & free-tier deployment constraints.

---

## ADR-01: Seat Reservation Timing & Concurrency Control

### Context
Students must be able to request seats on rides without allowing two concurrent requests or driver actions to double-book the final seat. Cancellation must restore seats at most once.

### Alternatives Considered
1. **Reserve seats immediately at `PENDING` request creation** with a background expiration worker.
   - *Rejected*: On free serverless/scale-to-zero hosting without a persistent background worker daemon, expired-hold sweeps are unreliable, and unreviewed `PENDING` requests would artificially block real passengers from booking open seats.
2. **Optimistic locking only** via a version column without row locks.
   - *Viable*, but adds retry complexity at the service boundary compared to short row-locked transactions.
3. **Reserve seats atomically upon driver acceptance (`PENDING -> ACCEPTED`) using row-level locking + conditional SQL `UPDATE` (Chosen).**

### Decision & Justification
- Seats remain available to incoming requests while bookings are `PENDING` (though a request exceeding current `available_seats` is rejected early, and a partial unique index `uq_bookings_active_ride_passenger` prevents duplicate active requests by the same student on the same ride).
- When the driver clicks **Accept**, `booking_service.accept_booking` executes inside an ACID transaction:
  1. Acquires row locks in canonical `Ride -> Booking` parent-before-child order (`SELECT ... FOR UPDATE` on PostgreSQL) to eliminate deadlock cycles with concurrent cancellations.
  2. Verifies driver ownership (`403` otherwise) and strict state transition (`PENDING -> ACCEPTED`, `409` otherwise).
  3. Issues a conditional SQL update: `UPDATE rides SET available_seats = available_seats - :seats WHERE id = :ride_id AND available_seats >= :seats AND status = 'PUBLISHED'`.
  4. Transitions `Ride.status` to `FULL` when `available_seats == 0`, freezes the Decimal fare snapshot on the `Booking`, and commits.
- If two requests compete for the last seat, the second fails with **HTTP 409 Conflict**.
- **Duplicate-safe cancellation**: `cancel_booking` uses a conditional `UPDATE` matching `Booking.status == previous_status` before restoring seats (`available_seats + seat_count <= initial_capacity`). Repeated cancellation attempts fail the state-transition check (`409`) and never restore seats twice.
- **Cancellation policy**: `PENDING` bookings can be cancelled anytime before departure; `ACCEPTED` bookings can be cancelled online up to **60 minutes** before departure.

---

## ADR-02: Two-Hour Driver Schedule Conflict Rule & Pricing Arithmetic

### Context
Drivers must not publish rides that overlap or depart less than two hours apart. Pricing must support a +25% **Front Seat Comfort** option safely in DZD.

### Decision & Justification
- **UTC storage + `Africa/Algiers` display**: All timestamps are normalized to UTC in PostgreSQL (`DateTime(timezone=True)`) and formatted in `Africa/Algiers` (UTC+1) on the client and in conflict error messages.
- **Schedule conflict window**: Each active ride (`PUBLISHED` or `FULL`) reserves `[departure_at, max(departure_at + estimated_duration_min, departure_at + 2h))`. Two rides conflict if their intervals overlap. This enforces at least a 2-hour gap between departures while also preventing overlaps when a longer inter-municipality trip exceeds 2 hours.
- **Concurrency safety on ride creation**: `create_ride` and `update_ride` lock the driver's `User` row (`SELECT ... FOR UPDATE`) before reading active rides and inserting/updating.
- **Financial arithmetic**: All fares use Python `Decimal` (`Numeric(10, 2)` in SQL) with `ROUND_HALF_UP` to the nearest whole DZD (`Decimal("1")`). Front Seat Comfort adds `round_dzd(base_fare * Decimal("0.25"))` (representing the single front passenger seat in a car) and is computed exclusively on the backend and frozen on `Booking` confirmation.

---

## ADR-03: External Mapping (OSRM / OpenStreetMap), Caching & Query Performance

### Context
The app must display routes with Leaflet/OpenStreetMap, compute road distance via the free OSRM API (`router.project-osrm.org`), suggest fares from `prix_carburant.json`, and stay resilient if OSRM is slow or down.

### Decision & Justification
- **Preset locations + optional Nominatim**: `backend/data/locations.json` provides instant coordinates for major Algerian university hubs and nearby municipalities without network dependency. Users can explicitly trigger an OpenStreetMap Nominatim lookup (`remote=true`, 3s timeout, `User-Agent` header) for unlisted towns.
- **OSRM with DB cache and graceful fallback**: `routing_service.estimate_route` checks `route_cache` (TTL 168 hours) keyed by rounded coordinates before calling OSRM with a `4.0s` timeout. If OSRM fails or times out, the endpoint returns `fallback_used: true` with a clear user warning instead of raising a 500 error, allowing rides to be published without a calculated distance.
- **Illustrative fuel configuration**: `backend/data/prix_carburant.json` stores clearly marked illustrative fuel prices and consumption constants; the resulting DZD amount is presented strictly as an optional suggestion.
- **SQL performance**: Indexes exist on `users.email`, `rides.driver_id`, `rides.departure_location`, `rides.destination_campus`, `rides.departure_at`, `(rides.status, rides.departure_at)`, `(rides.driver_id, rides.status)`, and `(bookings.ride_id, bookings.status)`. Queries use `joinedload` and `selectinload` to avoid N+1 queries.

---

## ADR-04: Security & Free-Tier Hosting Adaptation

### Context
The platform must enforce strict authentication/ownership and run reliably on free hosting tiers (Vercel Services for Vite frontend + FastAPI backend, and Neon Serverless PostgreSQL with `main`/`dev` branching).

### Decision & Justification
- **Authentication & passwords**: Passwords are hashed with **Argon2id** (`argon2-cffi`). Sessions use signed **HS256 JWTs** with configurable expiration.
- **Authorization & privacy**: All mutating/private endpoints verify JWT identity and resource ownership (`ride.driver_id == current_user.id`, `booking.passenger_id == current_user.id`). Public schemas (`UserPublic`) omit `email` and `password_hash`.
- **Input validation & CORS**: Pydantic v2 schemas validate all inputs; ORM queries eliminate SQL injection; CORS restricts origins to configured `localhost` dev URLs and the production frontend URL.
- **Free-tier adaptations**:
  - `GET /health` (`/api/health` on Vercel) executes `SELECT 1` for health checks and frontend wake-up detection.
  - The React API client displays a cold-start banner if an initial request takes longer than 2.2 seconds.
  - Avatars use external HTTPS URLs rather than local file uploads because serverless deployments have an ephemeral filesystem.
  - Database URLs normalize `postgres://` / `postgresql://` to `postgresql+psycopg://` with `pool_pre_ping=True` and `prepare_threshold=None` for Neon PgBouncer pooling (`DATABASE_URL`), while Alembic uses `DATABASE_URL_UNPOOLED` when provided.

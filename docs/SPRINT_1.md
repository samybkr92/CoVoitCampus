# Sprint 1 Report — CoVoitCampus

- **Sprint Scope**: Weeks 1–2 — Architecture, UML Modeling, PostgreSQL/Alembic Schema, Auth & Schedule Regulation
- **Kanban Board**: `[Insert Public GitHub Projects or Trello Board URL before final defense]`

## 1. Sprint Objectives
- Initialize GitHub repository, CI quality checks (`black`, `ruff`, `ESLint`, `Prettier`, `pytest`), and `.env.example`.
- Produce the 6 UML diagrams (`docs/UML_DIAGRAMS.md`) and `docs/ADR.md` covering modeling, concurrency, external routing, and free-tier deployment.
- Implement relational SQLAlchemy 2.0 models (`User`, `Ride`, `Booking`, `RouteCache`), Alembic migrations, Argon2id + HS256 JWT authentication, and ride publication with server-side 2-hour driver schedule conflict detection.
- Build the React + Vite + Tailwind UI foundation, theme system, navigation layout, authentication pages, and interactive full-screen 3D entry stage.

## 2. Work Breakdown (3-Member Team)
- **`samybkr92` (Lead Architecture, Backend & Deployment)**: Domain modeling, Alembic schema, JWT/Argon2 auth, 2-hour conflict service, Neon/Vercel integration, CI workflow, and responsive UI integration.
- **[Teammate 2 — Pending Push]**: `<Update after teammate commits/PRs are merged into main>`
- **[Teammate 3 — Pending Push]**: `<Update after teammate commits/PRs are merged into main>`

## 3. Obstacles Encountered
- **PostgreSQL Enum Downgrade & Pooled Connections**: Initial Neon setup revealed that PgBouncer pooled URLs require `prepare_threshold=None` in psycopg and direct unpooled connections (`DATABASE_URL_UNPOOLED`) for Alembic DDL, while PostgreSQL named ENUM types (`ride_status`, `booking_status`) needed explicit cleanup during `downgrade()`.
- **Time-Zone Normalization Between Client and API**: Handling local departure hours in `Africa/Algiers` (`UTC+1`) vs UTC PostgreSQL timestamps caused subtle day/time boundary edge cases during search filtering; resolved by normalizing inputs via Pydantic validators and comparing UTC intervals in `schedule_service.py`.
- **Serverless Path Prefixing**: Hosting both frontend and FastAPI on Vercel Services strips `/api` before reaching FastAPI, requiring `API_ROOT_PATH=/api` so Swagger UI (`/api/docs`) resolves `/api/openapi.json` properly.

## 4. Changement de Cap et Leçons Apprises
- **Changement de Cap**: Instead of decrementing `available_seats` immediately when a student creates a `PENDING` request (which would require a paid/persistent background worker to expire stale requests and allow unreviewed requests to block real passengers), we shifted seat reservation to **driver acceptance (`PENDING -> ACCEPTED`)** guarded by canonical row locks and a conditional SQL `UPDATE` (`available_seats >= seat_count`), backed by a partial unique index preventing duplicate active requests.
- **Leçons Apprises**: Validating Alembic migrations against a real PostgreSQL instance in GitHub Actions (not just SQLite in-memory tests) catches dialect issues such as partial index syntax and named ENUM lifecycles early. Locking rows in a strict parent-before-child order (`Ride` then `Booking`) eliminates concurrent transaction deadlocks.

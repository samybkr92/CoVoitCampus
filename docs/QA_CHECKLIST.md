# QA & Release Checklist

Use this checklist before merging a pull request into `main` or promoting a release.

## 1. Backend Checks (`backend/`)
- [ ] Formatting passes: `black --check .`
- [ ] Linting passes: `ruff check .`
- [ ] Migrations apply cleanly against an isolated PostgreSQL test database: `alembic upgrade head`
- [ ] Test suite passes with coverage gate (>= 80%):
  `pytest -v --cov=app --cov-report=term-missing:skip-covered --cov-fail-under=80`

## 2. Frontend Checks (`frontend/`)
- [ ] Formatting passes: `npm run format:check`
- [ ] EN/FR translations are in sync: `npm run i18n:check`
- [ ] Linting passes: `npm run lint`
- [ ] Unit tests pass: `npm test`
- [ ] Production build succeeds: `VITE_API_BASE_URL=/api npm run build`

## 3. Environment & Security Checks
- [ ] No `.env` files, tokens, passwords, or production credentials are committed.
- [ ] Required environment variables are set for the target environment (see [DEPLOYMENT.md](./DEPLOYMENT.md)): `ENVIRONMENT`, `DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS`, `VITE_API_BASE_URL`, `LOCAL_TIMEZONE`.
- [ ] `CORS_ORIGINS` lists explicit origins (no `*`) in production.
- [ ] `JWT_SECRET_KEY` is a strong random secret (>= 32 chars) in production.
- [ ] External APIs (OSRM, Nominatim) keep timeouts and graceful local fallbacks enabled.

## 4. Manual Integration Testing (Development Account)
Use a development-only account (never production credentials) to verify end-to-end flows:
- [ ] Login, logout, and session persistence work properly.
- [ ] Protected pages redirect unauthenticated users and enforce Driver vs. Passenger roles.
- [ ] Location autocomplete returns local Algerian presets, supports remote lookup (`Find coords`), and handles failures gracefully.
- [ ] Route estimation displays distance, duration, map preview, and suggested fare without stale responses overwriting newer selections.
- [ ] Publishing and editing a ride enforces validation and the 2-hour schedule conflict rule.
- [ ] Requesting, accepting, rejecting, and cancelling a booking updates seat availability accurately (including Front Seat Comfort +25% surcharge).
- [ ] EN / FR language toggle and responsive mobile/desktop layouts look clean.

## 5. Pull Request Review
- [ ] Diff is minimal, scoped to the task, and contains no unrelated changes or accidental deletions.
- [ ] All CI checks pass on the branch push and pull request targeting `main`.
- [ ] New or changed behavior is covered by automated tests.
- [ ] Public API contracts, database migrations, and documentation remain accurate.

## 6. Preview Deployment Verification
- [ ] Preview deployment builds and starts without errors.
- [ ] Health endpoint returns HTTP 200 with `{"status": "ok"}` (`/api/health` or `/health`).
- [ ] OpenAPI documentation loads (`/api/docs` or `/docs`).
- [ ] Direct SPA route navigation (e.g., `/explore`, `/login`) works after page refresh.
- [ ] Core smoke test (browse rides, view ride detail, login) passes against the preview URL before merging to `main`.

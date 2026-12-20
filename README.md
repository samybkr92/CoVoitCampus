# CoVoitCampus — Inter-Municipality University Carpooling

[![CoVoitCampus CI](https://github.com/samybkr92/CoVoitCampus/actions/workflows/ci.yml/badge.svg)](https://github.com/samybkr92/CoVoitCampus/actions/workflows/ci.yml)

**CoVoitCampus** is a full-stack student carpooling platform connecting students at the same university campus (e.g. USTHB, Blida Soumaa, Béjaïa Amizour) to share daily commutes from nearby municipalities.

---

## Project Links & Team

- **Deployed Frontend URL**: https://covoitcampus.vercel.app
- **Deployed Backend API URL**: https://covoitcampus.vercel.app/api
- **Interactive OpenAPI Docs**: https://covoitcampus.vercel.app/api/docs
- **Kanban Board**: `[Add public GitHub Projects or Trello URL here]`

### Team Members (3 Students)

- **Boubkeur Samy** (`@samybkr92`): Tech Lead, Front-End, UI/UX & Localization Lead 
- **Aidi Oussama**: (`@GitHubHandle`):Core Back-End, Database & Security Lead
- **Khaled Mohamed Redha**: (`@DIDA-KH`): External APIs, DevOps, QA & Agile Lead

---

## Implemented Architecture & Core Rules

- **Backend**: Python, FastAPI (`/docs` OpenAPI), SQLAlchemy 2.0, Alembic migrations, PostgreSQL (Neon/Supabase) with local SQLite fallback.
  - Layered structure: `app/api/routes/` → `app/services/` → `app/models/` + `app/schemas/`.
  - **Authentication & Security**: Argon2id password hashing, HS256 JWT bearer authentication, backend RBAC/ownership checks, strict Pydantic v2 validation, explicit CORS allowlist.
  - **Atomic Seat Reservation**: Seats are reserved upon driver acceptance inside a database transaction (`SELECT ... FOR UPDATE` + conditional SQL `UPDATE`), preventing overbooking under concurrent requests and guaranteeing single seat restoration on cancellation.
  - **2-Hour Driver Schedule Conflict Rule**: Enforced server-side when creating and editing rides (`User` row lock + UTC interval check).
  - **Front Seat Comfort (+25%)**: Computed on the backend using `Decimal` (`ROUND_HALF_UP` to nearest integer DZD) and frozen as a snapshot upon booking confirmation.
  - **Free Mapping & Routing**: Leaflet + OpenStreetMap tiles, free OSRM routing (`router.project-osrm.org`) with `route_cache` DB caching, `4.0s` timeout, graceful fallback, and illustrative `backend/data/prix_carburant.json` fare suggestions.
- **Frontend**: React 18, Vite, Tailwind CSS, React Context, Lucide icons, Leaflet, Three.js.
  - Responsive desktop/tablet/mobile layouts, React `ErrorBoundary`, loading/empty/error states, and serverless/DB cold-start wake-up banner (`GET /health`).

---

## Frontend Experience Notes

- **Languages (EN / FR):** switch from the header (or the workspace sidebar). The choice is stored in `localStorage`; first visit follows the browser language. Strings live in `frontend/src/i18n/fr.js` (English source text is the key, missing entries fall back to English and log `[i18n] missing FR translation` in dev). Use `const { t } = useI18n()` inside components, `translate()` from `i18n/runtime.js` elsewhere. Dates/prices follow the selected locale and static API error messages are translated too.
- **Landing journey:** the hero tells one story - **Campus in daylight -> golden sunset on the Autoroute -> Home at night**. Desktop uses the 3D scene (`Scroll3DScene`), phones use the illustrated `MobileHero`; both read the same clock from `src/lib/dayCycle.js`.
- **Brand intro:** a 5 second logo animation (`LogoSplash`) plays once per browser session. Click / Esc / Enter skips it. Add `?splash=1` to force it or `?splash=0` to disable it.
- **Roles:** an account is a **Driver or a Passenger** (enforced by the API). The UI now makes that visible: role toggle with confirmation (`RoleSwitchDialog`), role colours (pink = passenger, amber = driver), role-aware mobile tab bar, and route guards (`<ProtectedRoute role="driver">`) so a passenger opening a driver page gets a one-tap switch instead of API errors.

## Local Installation & Setup

### Prerequisites
- Python 3.12+
- Node.js 20+ (tested locally with Node 24 LTS)

### 1. Environment Variables
Copy `.env.example` to `.env` at the project root (or configure backend/frontend env vars):

```bash
cp .env.example .env
```

### 2. Backend Setup, Migrations & Seed Data

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Apply database migrations
alembic upgrade head

# Populate fictional academic demo data (development only)
python seed.py

# Start FastAPI server (http://localhost:8000, Swagger at /docs)
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Development-Only Demo Credentials

Running `backend/seed.py` creates these **fictional development-only** student accounts (never use in production):

| Active Role (Exclusive) | Email | Password |
| --- | --- | --- |
| Driver only (USTHB) | `yanis.driver@demo.covoitcampus.dz` | `DemoUser123!` |
| Driver only (Béjaïa) | `meriem.driver@demo.covoitcampus.dz` | `DemoUser123!` |
| Passenger only (USTHB) | `sofiane.passenger@demo.covoitcampus.dz` | `DemoUser123!` |
| Passenger only (Blida) | `lina.passenger@demo.covoitcampus.dz` | `DemoUser123!` |

---

## Run Everything with Docker (optional)

```bash
docker compose up --build                       # app: http://localhost:8080  |  API docs: http://localhost:8080/api/docs
docker compose --profile seed run --rm seed     # load the demo accounts and rides
```

PostgreSQL, the FastAPI backend and the nginx-served React app start together; migrations run automatically.

---

## Running Tests & Quality Checks

### Backend (`pytest`, `black`, `ruff`)

```bash
cd backend
.venv/bin/pytest -v --cov=app --cov-fail-under=80   # 33 tests: unit (pricing, 2-hour rule, state machine) + integration (API, RBAC, roles, concurrency)
.venv/bin/black --check .
.venv/bin/ruff check .
```

### Frontend (`Prettier`, `ESLint`, `Vite build`)

```bash
cd frontend
npm run format:check
npm run lint
npm run i18n:check   # every UI string and API error message has a French entry
npm run build
```

---

## Documentation Deliverables (`docs/`)

- [UML Diagrams (Use Case, Class, Sequence, State Machine, Activity, Deployment)](./docs/UML_DIAGRAMS.md)
- [Architecture Decision Record (ADR)](./docs/ADR.md)
- [Free-Tier Deployment Guide (Vercel + Neon, or Render + Vercel/Cloudflare + Neon, or Docker)](./docs/DEPLOYMENT.md)
- [Sprint 1 Report](./docs/SPRINT_1.md)
- [Sprint 2 Report](./docs/SPRINT_2.md)

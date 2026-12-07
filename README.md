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
- **samybkr92** (`@samybkr92`): Full-Stack Architecture, Backend Services, CI/CD & Vercel/Neon Deployment
- **[Teammate 2 — Pending Push]**: `<Full Name / @GitHubHandle>`
- **[Teammate 3 — Pending Push]**: `<Full Name / @GitHubHandle>`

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

| Role / Capability | Email | Password |
| --- | --- | --- |
| Driver & Passenger (USTHB) | `yanis.driver@demo.covoitcampus.dz` | `DemoUser123!` |
| Driver & Passenger (Béjaïa) | `meriem.driver@demo.covoitcampus.dz` | `DemoUser123!` |
| Passenger only (USTHB) | `sofiane.passenger@demo.covoitcampus.dz` | `DemoUser123!` |
| Driver & Passenger (Blida) | `lina.both@demo.covoitcampus.dz` | `DemoUser123!` |

---

## Running Tests & Quality Checks

### Backend (`pytest`, `black`, `ruff`)

```bash
cd backend
.venv/bin/pytest -v
.venv/bin/black --check app tests seed.py
.venv/bin/ruff check app tests seed.py
```

### Frontend (`Prettier`, `ESLint`, `Vite build`)

```bash
cd frontend
npm run format:check
npm run lint
npm run build
```

---

## Documentation Deliverables (`docs/`)

- [UML Diagrams (Use Case, Class, Sequence, State Machine, Activity, Deployment)](./docs/UML_DIAGRAMS.md)
- [Architecture Decision Record (ADR)](./docs/ADR.md)
- [Free-Tier Deployment Guide](./docs/DEPLOYMENT.md)
- [Sprint 1 Report](./docs/SPRINT_1.md)
- [Sprint 2 Report](./docs/SPRINT_2.md)

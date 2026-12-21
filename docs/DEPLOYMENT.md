# Deployment Guide (100% Free Hosting Stack)

Two supported layouts, both free and without a credit card:

| Layout | Frontend | Backend API | Database |
| --- | --- | --- | --- |
| **A. Single Vercel project** (current `vercel.json`) | Vercel | Vercel Services (FastAPI) | Neon |
| **B. Course-spec stack** (`render.yaml`) | Vercel / Cloudflare Pages / Firebase Hosting | **Render** Web Service | Neon or Supabase |

You can also run everything locally with `docker compose up --build` (see section 4).

Layout A is described below, layout B in section 3.

---

This guide explains how **CoVoitCampus** deploys on free tiers without a credit card:
- **Database**: Neon Serverless PostgreSQL (`neon.tech`)
- **Frontend & Backend API**: Vercel (`vercel.com`) using **Vercel Services** (Beta) in a single project defined by root `vercel.json`

> **Important**: Never commit `.env` files or production secrets to Git.

---

## 1. Provision & Migrate Neon PostgreSQL

1. Create a free project on **Neon** (e.g., `aws-eu-central-1` Frankfurt).
2. Apply Alembic migrations against the **direct (unpooled)** connection string (`DATABASE_URL_UNPOOLED`), then optionally run `seed.py` for demo data:

```bash
cd backend
DATABASE_URL_UNPOOLED="postgresql+psycopg://USER:PASSWORD@HOST/neondb?sslmode=require" .venv/bin/alembic upgrade head
DATABASE_URL="postgresql+psycopg://USER:PASSWORD@HOST-pooler/neondb?sslmode=require" .venv/bin/python seed.py
```

---

## 2. Deploy Frontend + FastAPI Backend Together on Vercel

Root `vercel.json` defines two Vercel Services inside one project (`covoitcampus`):
- `frontend` (`root: "frontend"`, Vite SPA with `/index.html` fallback)
- `backend` (`root: "backend"`, FastAPI `app.main:app`, stripped `/api/*` prefix)

Configure these **Environment Variables** on the Vercel project (`Production` and `Preview`):

| Variable | Example / Value | Notes |
| --- | --- | --- |
| `ENVIRONMENT` | `production` | Enables strict JWT secret startup check |
| `DATABASE_URL` | `postgresql://...-pooler.../neondb?sslmode=require` | Neon pooled URL |
| `JWT_SECRET_KEY` | `<random secret>` | Generate via `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `API_ROOT_PATH` | `/api` | Ensures Swagger `/api/docs` loads `/api/openapi.json` |
| `VITE_API_BASE_URL` | `/api` | Same-origin API path for Vite build |
| `CORS_ORIGINS` | `https://covoitcampus.vercel.app` | Production frontend origin |
| `LOCAL_TIMEZONE` | `Africa/Algiers` | Campus display timezone |

Deploy from the repository root (or push to `main` with Git integration enabled):

```bash
vercel deploy --prod -y
```

Verify:
- Frontend: `https://covoitcampus.vercel.app`
- Health check: `https://covoitcampus.vercel.app/api/health`
- Swagger UI: `https://covoitcampus.vercel.app/api/docs`

---

## 3. Layout B — Backend on Render, Frontend on Vercel / Cloudflare / Firebase

1. **Database**: create a free Neon (or Supabase) project and keep the pooled connection string.
2. **Backend on Render**: *New + → Blueprint* and select this repository. Render reads `render.yaml`
   (Docker runtime, `rootDir: backend`, health check `GET /health`) and creates `covoitcampus-api`.
   In the Render dashboard set:

   | Variable | Value |
   | --- | --- |
   | `ENVIRONMENT` | `production` (already in the blueprint) |
   | `JWT_SECRET_KEY` | generated automatically by the blueprint |
   | `DATABASE_URL` | Neon/Supabase pooled URL (`postgresql://...?sslmode=require`) |
   | `CORS_ORIGINS` | your frontend origin, e.g. `https://covoitcampus.vercel.app` (no wildcard) |

   The container applies `alembic upgrade head` at every start. Load the demo data once from your machine:
   `DATABASE_URL="<same url>" python backend/seed.py`.
3. **Frontend**: deploy `frontend/` to Vercel, Cloudflare Pages or Firebase Hosting with build command
   `npm run build`, output `dist`, and the variable `VITE_API_BASE_URL=https://covoitcampus-api.onrender.com`
   (use your service URL). Add a rewrite of every path to `/index.html` (SPA routing).
4. **Verify**: `https://<service>.onrender.com/health` returns `{"status":"ok"}` and
   `https://<service>.onrender.com/docs` serves the Swagger UI.

> Render's free web service sleeps after ~15 minutes without traffic (about 30 s to wake up). The frontend
> pings `GET /health` on load and shows a waiting banner, so users are never left with a blank screen.

---

## 4. Local Full Stack with Docker Compose

```bash
docker compose up --build                       # http://localhost:8080  (API docs at /api/docs)
docker compose --profile seed run --rm seed     # demo users and rides
```

`docker-compose.yml` starts PostgreSQL 17, the FastAPI container (non-root, migrations on start) and the
nginx container serving the Vite build, which proxies `/api` to the backend.

---

## 5. Cold-Start Handling

Free-tier serverless functions and Neon scale-to-zero computes can take a few seconds on the first request after inactivity:
- CoVoitCampus exposes `GET /health` (`/api/health` on Vercel) and automatically pings it on load.
- If a request takes longer than 2.2 seconds, the frontend displays a non-blocking banner informing the user that the API is waking up.

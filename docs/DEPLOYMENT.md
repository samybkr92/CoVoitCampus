# Deployment Guide (100% Free Hosting Stack — Vercel + Neon)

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

## 3. Cold-Start Handling

Free-tier serverless functions and Neon scale-to-zero computes can take a few seconds on the first request after inactivity:
- CoVoitCampus exposes `GET /health` (`/api/health` on Vercel) and automatically pings it on load.
- If a request takes longer than 2.2 seconds, the frontend displays a non-blocking banner informing the user that the API is waking up.

# PayRequest Hub

A P2P payment request application. Built with React + Vite (frontend) and Hono (API), deployed to Vercel.

## Live Demo

_(Add Vercel URL after deployment)_

## Run Locally with Docker

Prerequisites: Docker Desktop installed and running.

```bash
git clone https://github.com/harunu/payrequest-hub
cd payrequest-hub
docker compose up --build
```

Open http://localhost:5173

No email setup needed — use the **Quick Login** buttons on the login page.

Reset database: `docker compose down -v && docker compose up --build`

## Run E2E Tests

```bash
# Against Docker (recommended for local)
docker compose up --build -d
npx playwright install chromium
npx playwright test
# Videos saved to /e2e/videos/
```

## Tech Stack

- **Frontend:** React + Vite + React Router + Tailwind CSS + shadcn/ui
- **API:** Node.js + Hono (serverless on Vercel, Node.js server in Docker)
- **Database:** Supabase (PostgreSQL) / PostgreSQL 15 (Docker)
- **Auth:** Supabase magic link + HTTP-only session cookie (Docker: dev-session)
- **Money:** decimal.js — never native float
- **Deployment:** Vercel (frontend + API, single project)
- **E2E:** Playwright with video recording
- **CI/CD:** GitHub Actions -> Vercel

## Deploy to Vercel

1. Create a Vercel project linked to this repository
2. Set environment variables in Vercel dashboard (see `.env.example`)
3. Push to `main` — GitHub Actions deploys automatically

Required Vercel env vars:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SESSION_SECRET` (generate: `openssl rand -base64 32`)
- `DOCKER_MODE=false`
- `VITE_API_URL=""` (empty string)

## Apply Supabase Migrations

```bash
npx supabase login
npx supabase link --project-ref sxmgxdapctuksbovlplg
npx supabase db push
```

## Spec-Kit Process

Built following GitHub Spec-Kit workflow. See `/spec/spec.md`, `/spec/plan.md`, `/spec/tasks.md`.

## AI Tools Used

- **Lovable:** Frontend scaffolding (React + Vite + React Router + shadcn/ui)
- **Claude Code:** API, Docker, CI/CD, E2E tests, integration

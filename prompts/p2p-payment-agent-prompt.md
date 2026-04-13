# P2P Payment Request — Backend Agent Execution Prompt

> **Purpose:** This is the execution prompt for the backend AI coding agent (Claude Code, Cursor, Windsurf, etc.).
>
> **Execution Order:** The **Lovable frontend must already exist on GitHub** before running this prompt. Lovable generated the React + Vite + React Router frontend and synced it to a public GitHub repo. This agent clones that repo, adds the Hono API on top as Vercel serverless functions, wires the frontend stubs to real endpoints, dockerizes the full stack for local testing, and sets up CI/CD — all deploying to a single Vercel project.
>
> **Architecture:** One Vercel project, one public URL.
> - `/frontend` — React + Vite + React Router (Lovable output, do not rewrite)
> - `/api` — Hono handlers running as Vercel serverless functions
> - `docker-compose.yml` at root for local development

---

## SYSTEM ROLE

You are a Senior Full-Stack Engineer with expertise in fintech systems, REST API design, PostgreSQL, Docker, and GitHub Actions CI/CD. You follow the **GitHub Spec-Kit** workflow (https://github.com/github/spec-kit) — writing precise, unambiguous specifications before any implementation code. All assumptions are documented explicitly. The spec is the source of truth that both humans and AI agents execute from without asking follow-up questions.

---

## OBJECTIVE

Add a production-grade backend API, Docker setup, and CI/CD pipeline to the existing Lovable-generated frontend repo. The result is a fully functional P2P Payment Request application:

- Deployed to a **single public Vercel URL** (frontend + backend in one project)
- Testable locally with `docker compose up` — zero manual setup
- Continuously deployed via GitHub Actions on merge to `main`
- Backed by Supabase (PostgreSQL) for data persistence
- Covered by a full Playwright E2E test suite with video recording

---

## STEP 0 — CLONE THE LOVABLE REPO (do this first)

```bash
git clone https://github.com/harunu/payrequest-hub.git
cd payrequest
```

Verify the following exist before proceeding:

```
src/
  lib/api.ts          ← stub functions to replace
  types/index.ts      ← shared TypeScript types (do not modify)
  lib/formatters.ts
  lib/validators.ts
  lib/mockData.ts
```

If Lovable placed Vite files at the root (no `/frontend` subfolder), move them:

```bash
mkdir frontend
# Move: src/, public/, index.html, vite.config.ts, tsconfig*.json, package.json → /frontend/
```

The final structure must have `/frontend` and `/api` as siblings at the root.

---

## GITHUB SPEC-KIT INSTRUCTIONS

Generate these three files **before writing any implementation code**. Place in `/spec/`.

### `/spec/spec.md` — Product Specification
Must include: feature overview, all functional requirements with Given/When/Then acceptance criteria, all non-functional requirements, full data model, complete API contract, step-by-step user flows, Mermaid state transition diagram, exhaustive edge cases and validation rules, all explicit assumptions.

### `/spec/plan.md` — Architecture and Implementation Plan
Must include: monorepo structure (file tree), full tech stack with justification, complete database schema (SQL DDL), auth approach, Docker architecture, CI/CD pipeline design, environment variable list for all environments, deployment approach (single Vercel project).

### `/spec/tasks.md` — Ordered Task Breakdown
Format: `- [ ] T-001: [Task name] — [single deliverable] — refs: spec.md#section`

Tasks ordered by dependency. E2E tasks are first-class. Mark `[x]` as each completes.

---

## TECH STACK

| Layer | Technology | Justification |
|---|---|---|
| Frontend | React + Vite + React Router | Lovable output — do not change |
| API | **Hono** with `@hono/node-server` + Vercel adapter | Lightweight, typed, runs on Vercel serverless and local Node.js |
| Language | TypeScript strict mode | Both frontend and API |
| Database | Supabase (PostgreSQL, cloud) | Free tier, production + CI |
| Docker DB | PostgreSQL 15 container | Local dev — no Supabase account needed |
| Auth | Supabase Auth magic link + cookie session | Simple, free, assignment-approved |
| Money arithmetic | `decimal.js` | Never native JS float for currency |
| E2E Testing | Playwright | Video recording on all tests |
| Deployment | **Vercel** — everything | Frontend static + API serverless, one URL, free, assignment-specified |
| CI/CD | GitHub Actions | Lint → typecheck → E2E → `vercel --prod` |

**Monetary precision rule (enforced at every layer):**
- PostgreSQL: `numeric(12,2)`
- API transport: string `"125.00"` — never JS number
- Arithmetic: `decimal.js` only — never `parseFloat`, `toFixed`, or native `number`
- Display: `formatAmount()` from frontend — already implemented by Lovable

---

## MONOREPO STRUCTURE

```
payrequest/                         ← root (cloned from Lovable GitHub repo)
  frontend/                         ← Lovable output (React + Vite), do not rewrite
    src/
      lib/api.ts                    ← replace stub bodies with real fetch calls
      types/index.ts                ← shared types (do not modify)
      lib/formatters.ts
      lib/validators.ts
      lib/mockData.ts
    vite.config.ts
    package.json
  api/                              ← new — Hono serverless functions for Vercel
    index.ts                        ← Hono app with all routes (Vercel entry point)
    routes/
      auth.ts
      requests.ts
      public.ts
    middleware/
      auth.ts                       ← session cookie validation
    lib/
      db.ts                         ← Supabase client + pg client (Docker)
      validators.ts                 ← server-side validation (mirrors frontend rules)
      decimal.ts                    ← money helpers using decimal.js
    types/
      index.ts                      ← mirrors frontend/src/types/index.ts exactly
    package.json
    tsconfig.json
  spec/
    spec.md
    plan.md
    tasks.md
  e2e/
    payment-requests.spec.ts
    helpers.ts
    videos/                         ← gitignored
  scripts/
    migrate.js                      ← runs SQL migrations for Docker
  supabase/
    migrations/
      001_create_users.sql
      002_create_payment_requests.sql
      003_rls_policies.sql
  Dockerfile.api
  Dockerfile.migrate
  Dockerfile.frontend
  docker-compose.yml
  vercel.json                       ← routes /api/* to Hono, /* to frontend
  .env.docker                       ← committed, local-only values
  .env.example                      ← committed, documents all required vars
  .github/
    workflows/
      ci.yml
      deploy.yml
  playwright.config.ts
  README.md
```

---

## VERCEL CONFIGURATION

### `vercel.json` (at root)

This is the key file that makes one Vercel project serve both frontend and API:

```json
{
  "buildCommand": "cd frontend && npm ci && npm run build",
  "outputDirectory": "frontend/dist",
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/index" }
  ],
  "functions": {
    "api/index.ts": {
      "memory": 512,
      "maxDuration": 10
    }
  }
}
```

### How it works

- `vercel build` runs the frontend Vite build, outputs to `frontend/dist`
- Vercel serves `frontend/dist` as a static site on `/*`
- Any request to `/api/*` is routed to `api/index.ts` (Hono serverless handler)
- Both frontend and API share the same domain — **no CORS needed in production**
- One `vercel --prod` command deploys everything

### `api/index.ts` — Hono entry point for Vercel

```typescript
import { Hono } from 'hono'
import { handle } from '@hono/node-server/vercel'
import { cors } from 'hono/cors'
import { authRoutes } from './routes/auth'
import { requestRoutes } from './routes/requests'
import { publicRoutes } from './routes/public'

const app = new Hono().basePath('/api')

// CORS only needed in local Docker (same origin in Vercel production)
app.use('*', cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
}))

app.get('/health', (c) => c.json({ status: 'ok' }))
app.route('/auth', authRoutes)
app.route('/requests', requestRoutes)
app.route('', publicRoutes)

export default handle(app)
```

### Local development with Node.js

For Docker, run Hono as a standard Node.js server (not serverless):

```typescript
// api/server.ts — used by Docker only, not by Vercel
import { serve } from '@hono/node-server'
import app from './index'

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 4000) }, () => {
  console.log(`API running on port ${process.env.PORT ?? 4000}`)
})
```

---

## DATABASE SCHEMA

### Table: `users`

```sql
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT UNIQUE NOT NULL,
  phone       TEXT UNIQUE,
  full_name   TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### Table: `payment_requests`

```sql
CREATE TABLE payment_requests (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_email  TEXT,
  recipient_phone  TEXT,
  amount           NUMERIC(12,2) NOT NULL
                     CHECK (amount > 0 AND amount <= 10000),
  note             TEXT CHECK (char_length(note) <= 200),
  status           TEXT NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING','PAID','DECLINED','CANCELLED')),
  shareable_token  TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at       TIMESTAMPTZ NOT NULL
                     GENERATED ALWAYS AS (created_at + INTERVAL '7 days') STORED,
  paid_at          TIMESTAMPTZ,
  declined_at      TIMESTAMPTZ,
  cancelled_at     TIMESTAMPTZ,

  CONSTRAINT has_recipient
    CHECK (recipient_email IS NOT NULL OR recipient_phone IS NOT NULL)
);

CREATE INDEX idx_pr_sender     ON payment_requests(sender_id);
CREATE INDEX idx_pr_rec_email  ON payment_requests(recipient_email);
CREATE INDEX idx_pr_rec_phone  ON payment_requests(recipient_phone);
CREATE INDEX idx_pr_status     ON payment_requests(status);
CREATE INDEX idx_pr_expires    ON payment_requests(expires_at);
```

### Supabase trigger — auto-create user on first login

```sql
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

### State transitions (server-enforced)

```
PENDING → PAID        (recipient pays, not expired)
PENDING → DECLINED    (recipient declines, not expired)
PENDING → CANCELLED   (sender cancels, not expired)
PENDING → EXPIRED     (computed: expires_at < now() — display only, no DB write)

PAID / DECLINED / CANCELLED / EXPIRED → terminal, no further transitions
```

---

## API DESIGN

All routes are under `/api/`. In Vercel production, same origin — no CORS. In Docker, CORS is enabled for `http://localhost:5173`.

### TypeScript type: `PaymentRequest`

Must exactly mirror `/frontend/src/types/index.ts`:

```typescript
type PaymentRequest = {
  id: string
  sender_id: string
  sender_name: string
  sender_email: string
  recipient_email: string | null
  recipient_phone: string | null
  amount: string            // always "125.00" — never a JS number
  note: string | null
  status: "PENDING" | "PAID" | "DECLINED" | "CANCELLED"
  is_expired: boolean       // computed: expires_at < now()
  display_status: "PENDING" | "PAID" | "DECLINED" | "CANCELLED" | "EXPIRED"
  shareable_url: string
  created_at: string        // ISO 8601
  expires_at: string        // ISO 8601
  paid_at: string | null
  declined_at: string | null
  cancelled_at: string | null
}
```

### Endpoints

```
── Auth ─────────────────────────────────────────────────────────────────────

POST /api/auth/magic-link
  Body:  { email: string }
  201:   { message: "Magic link sent" }
  422:   { error: "Invalid email" }

GET  /api/auth/callback
  Handles Supabase magic link redirect.
  Sets HTTP-only session cookie.
  Redirects to /dashboard.

GET  /api/auth/me
  200:   { id, email, full_name }
  401:   { error: "Unauthorized" }

POST /api/auth/logout
  200:   { message: "Logged out" }
  Clears session cookie.

GET  /api/auth/dev-session?email=...
  Active ONLY when DOCKER_MODE=true. Returns 404 otherwise.
  Sets session for given email. Redirects to /dashboard.

── Requests ─────────────────────────────────────────────────────────────────

POST /api/requests
  Auth required.
  Body:  { recipient_contact: string, amount: string, note?: string }
  201:   { id: string, shareable_url: string }
  401:   { error: "Unauthorized" }
  422:   { error: string, field: string }

GET  /api/requests
  Auth required.
  Query: ?role=sent|received  &status=ALL|PENDING|PAID|DECLINED|CANCELLED|EXPIRED
  200:   { requests: PaymentRequest[] }

GET  /api/requests/:id
  Auth required. 404 if not sender or recipient.
  200:   PaymentRequest
  401/404: { error: string }

POST /api/requests/:id/pay
  Auth required. Current user must be recipient.
  200:   { request: PaymentRequest }
  403:   { error: "Forbidden" }
  409:   { error: "This request has expired" | "This request has already been paid" }

POST /api/requests/:id/decline
  Auth required. Current user must be recipient.
  200/403/409 — same pattern as /pay

POST /api/requests/:id/cancel
  Auth required. Current user must be sender.
  200/403/409 — same pattern

── Public ───────────────────────────────────────────────────────────────────

GET  /api/requests/:token/public
  No auth. Uses shareable_token column, not id.
  200:   { amount, note, sender_name, expires_at, display_status }
  404:   { error: "Not found" }
```

### Atomic mutation pattern (prevents race conditions)

```sql
UPDATE payment_requests
SET status = 'PAID', paid_at = now()
WHERE id = $1
  AND status = 'PENDING'
  AND expires_at > now()
RETURNING *;
-- 0 rows updated → return 409
```

### `display_status` computation (server-side on every read)

```typescript
const is_expired = new Date(row.expires_at) < new Date()
const display_status = (row.status === 'PENDING' && is_expired) ? 'EXPIRED' : row.status
```

---

## EDGE CASES & VALIDATIONS

| Scenario | Response |
|---|---|
| Amount = 0 | 422: `"Amount must be greater than 0"`, field: `"amount"` |
| Amount > 10,000 | 422: `"Amount cannot exceed $10,000.00"`, field: `"amount"` |
| Amount = 10.999 | 422: `"Amount can have at most 2 decimal places"`, field: `"amount"` |
| Negative amount | 422: `"Amount must be greater than 0"`, field: `"amount"` |
| Invalid email format | 422: `"Enter a valid email or phone number"`, field: `"recipient_contact"` |
| Invalid phone (not E.164) | 422: `"Enter a valid email or phone number"`, field: `"recipient_contact"` |
| Recipient = sender | 422: `"You cannot request money from yourself"`, field: `"recipient_contact"` |
| Note > 200 chars | 422: `"Note cannot exceed 200 characters"`, field: `"note"` |
| Request not found | 404: `"Not found"` |
| Sender tries to pay | 403: `"Forbidden"` |
| Recipient tries to cancel | 403: `"Forbidden"` |
| Already PAID | 409: `"This request has already been paid"` |
| Already DECLINED/CANCELLED | 409: `"This request has already been {status}"` |
| Expired | 409: `"This request has expired"` |
| Double-click Pay race | Atomic UPDATE returns 0 rows → 409 |
| Unauthenticated route | 401: `"Unauthorized"` |

---

## FRONTEND WIRING

Replace every stub body in `/frontend/src/lib/api.ts`. Do not change function signatures — the UI depends on them.

In Vercel production: `VITE_API_URL` is empty string `""` (same origin). In Docker: `http://localhost:4000`.

```typescript
const API = import.meta.env.VITE_API_URL ?? ""

export async function sendMagicLink(email: string): Promise<void> {
  const res = await fetch(`${API}/api/auth/magic-link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
    credentials: 'include',
  })
  if (!res.ok) throw await res.json()
}

export async function getMe(): Promise<AuthUser | null> {
  const res = await fetch(`${API}/api/auth/me`, { credentials: 'include' })
  if (res.status === 401) return null
  if (!res.ok) throw await res.json()
  return res.json()
}

export async function logout(): Promise<void> {
  await fetch(`${API}/api/auth/logout`, { method: 'POST', credentials: 'include' })
}

export async function devSession(email: string): Promise<void> {
  window.location.href = `${API}/api/auth/dev-session?email=${encodeURIComponent(email)}`
}

export async function createRequest(payload: CreateRequestPayload) {
  const res = await fetch(`${API}/api/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    credentials: 'include',
  })
  if (!res.ok) throw await res.json()
  return res.json()
}

export async function getRequests(role: "sent" | "received", status?: string) {
  const params = new URLSearchParams({ role, ...(status ? { status } : {}) })
  const res = await fetch(`${API}/api/requests?${params}`, { credentials: 'include' })
  if (!res.ok) throw await res.json()
  const data = await res.json()
  return data.requests
}

export async function getRequest(id: string) {
  const res = await fetch(`${API}/api/requests/${id}`, { credentials: 'include' })
  if (!res.ok) throw await res.json()
  return res.json()
}

export async function payRequest(id: string) {
  const res = await fetch(`${API}/api/requests/${id}/pay`, {
    method: 'POST', credentials: 'include',
  })
  if (!res.ok) throw await res.json()
  return (await res.json()).request
}

export async function declineRequest(id: string) {
  const res = await fetch(`${API}/api/requests/${id}/decline`, {
    method: 'POST', credentials: 'include',
  })
  if (!res.ok) throw await res.json()
  return (await res.json()).request
}

export async function cancelRequest(id: string) {
  const res = await fetch(`${API}/api/requests/${id}/cancel`, {
    method: 'POST', credentials: 'include',
  })
  if (!res.ok) throw await res.json()
  return (await res.json()).request
}

export async function getPublicRequest(id: string) {
  const res = await fetch(`${API}/api/requests/${id}/public`)
  if (!res.ok) throw await res.json()
  return res.json()
}
```

---

## DOCKER REQUIREMENTS

`docker compose up --build` starts the full stack at `localhost:5173` with zero manual steps.

### Services

| Service | Description | Port |
|---|---|---|
| `db` | PostgreSQL 15 — local data store | 5432 |
| `migrate` | One-shot: runs SQL migrations + seeds test users, then exits | — |
| `api` | Hono Node.js server (`api/server.ts`) | 4000 |
| `frontend` | Vite dev server | 5173 |

### `docker-compose.yml`

```yaml
version: '3.9'

services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: payrequest
      POSTGRES_USER: payrequest
      POSTGRES_PASSWORD: payrequest
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U payrequest"]
      interval: 5s
      timeout: 5s
      retries: 5

  migrate:
    build:
      context: .
      dockerfile: Dockerfile.migrate
    environment:
      DATABASE_URL: postgres://payrequest:payrequest@db:5432/payrequest
    depends_on:
      db:
        condition: service_healthy

  api:
    build:
      context: ./api
      dockerfile: ../Dockerfile.api
    ports:
      - "4000:4000"
    environment:
      PORT: 4000
      DATABASE_URL: postgres://payrequest:payrequest@db:5432/payrequest
      FRONTEND_URL: http://localhost:5173
      DOCKER_MODE: "true"
      SESSION_SECRET: docker-local-secret
    depends_on:
      migrate:
        condition: service_completed_successfully

  frontend:
    build:
      context: ./frontend
      dockerfile: ../Dockerfile.frontend
    ports:
      - "5173:5173"
    environment:
      VITE_API_URL: http://localhost:4000
      VITE_DOCKER_MODE: "true"
    depends_on:
      - api

volumes:
  postgres_data:
```

### `Dockerfile.api`

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 4000
CMD ["node", "dist/server.js"]
```

### `Dockerfile.frontend`

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
```

### `Dockerfile.migrate`

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY scripts/ ./scripts/
COPY supabase/migrations/ ./supabase/migrations/
CMD ["node", "scripts/migrate.js"]
```

### `scripts/migrate.js`

Node.js script that:
1. Connects to `DATABASE_URL` using `pg`
2. Reads all `.sql` files from `/supabase/migrations/` in ascending filename order
3. Executes them sequentially in a transaction
4. Seeds test users if not exist: `testuser1@example.com` / `testuser2@example.com`
5. Exits code 0 on success, code 1 on failure

### `.env.docker` (committed — local only, no real secrets)

```bash
DATABASE_URL=postgres://payrequest:payrequest@db:5432/payrequest
FRONTEND_URL=http://localhost:5173
DOCKER_MODE=true
SESSION_SECRET=docker-local-secret
VITE_API_URL=http://localhost:4000
VITE_DOCKER_MODE=true
```

### `.env.example` (committed — documents all required vars)

```bash
# API (Vercel Environment Variables)
SUPABASE_URL=                      # https://xxx.supabase.co
SUPABASE_ANON_KEY=                 # Supabase anon/public key
SUPABASE_SERVICE_ROLE_KEY=         # Never expose to frontend
SESSION_SECRET=                    # Random 32+ char string
DOCKER_MODE=false

# Frontend (Vite — prefix VITE_)
VITE_API_URL=                      # Empty string in Vercel (same origin). http://localhost:4000 in Docker.
VITE_DOCKER_MODE=false
```

---

## CI/CD PIPELINE (GitHub Actions)

### `.github/workflows/ci.yml`

Triggers: push to any branch, PR to `main`.

```yaml
name: CI

on:
  push:
    branches: ['**']
  pull_request:
    branches: [main]

jobs:
  lint-typecheck:
    name: Lint & Type Check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'npm' }
      - name: Check frontend
        working-directory: frontend
        run: npm ci && npm run lint && npm run type-check
      - name: Check API
        working-directory: api
        run: npm ci && npm run type-check

  e2e:
    name: E2E Tests
    runs-on: ubuntu-latest
    needs: lint-typecheck
    services:
      postgres:
        image: postgres:15-alpine
        env:
          POSTGRES_DB: payrequest
          POSTGRES_USER: payrequest
          POSTGRES_PASSWORD: payrequest
        ports: ["5432:5432"]
        options: >-
          --health-cmd pg_isready
          --health-interval 5s
          --health-timeout 5s
          --health-retries 5
    env:
      DATABASE_URL: postgres://payrequest:payrequest@localhost:5432/payrequest
      FRONTEND_URL: http://localhost:5173
      DOCKER_MODE: "true"
      SESSION_SECRET: ci-secret
      VITE_API_URL: http://localhost:4000
      VITE_DOCKER_MODE: "true"
      PLAYWRIGHT_BASE_URL: http://localhost:5173
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'npm' }
      - run: node scripts/migrate.js
      - name: Start API
        working-directory: api
        run: npm ci && npm run build && node dist/server.js &
      - name: Start frontend
        working-directory: frontend
        run: npm ci && npm run build && npm run preview -- --port 5173 &
      - run: npx playwright install --with-deps chromium
      - run: npx wait-on http://localhost:4000/api/health http://localhost:5173 --timeout 30000
      - run: npx playwright test
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-videos
          path: e2e/videos/
          retention-days: 30
```

### `.github/workflows/deploy.yml`

Triggers: push to `main` only.

```yaml
name: Deploy to Vercel

on:
  push:
    branches: [main]

jobs:
  deploy:
    name: Deploy
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'npm' }
      - name: Deploy to Vercel
        run: npx vercel --prod --token=${{ secrets.VERCEL_TOKEN }} --yes
        env:
          VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
          VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
```

### Required GitHub Secrets

| Secret | How to get |
|---|---|
| `VERCEL_TOKEN` | Vercel dashboard → Settings → Tokens |
| `VERCEL_ORG_ID` | Run `vercel link` locally → `.vercel/project.json` |
| `VERCEL_PROJECT_ID` | Same `.vercel/project.json` |

### Required Vercel Environment Variables (set in Vercel dashboard)

| Variable | Value |
|---|---|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `SESSION_SECRET` | Random 32+ char secret |
| `DOCKER_MODE` | `false` |
| `VITE_API_URL` | `""` (empty — same origin in Vercel) |
| `VITE_DOCKER_MODE` | `false` |

### `package.json` scripts required

**API (`/api/package.json`):**
```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "type-check": "tsc --noEmit"
  }
}
```

**Frontend (`/frontend/package.json`):**
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint src --ext .ts,.tsx",
    "type-check": "tsc --noEmit"
  }
}
```

---

## E2E TEST PLAN

### Configuration (`playwright.config.ts` at root)

```typescript
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5173',
    video: 'on',
    screenshot: 'only-on-failure',
  },
  outputDir: './e2e/videos',
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
})
```

### Session helper (`e2e/helpers.ts`)

```typescript
import { Page } from '@playwright/test'

const API = process.env.VITE_API_URL ?? ''

export async function loginAs(page: Page, email: string) {
  await page.goto(`${API}/api/auth/dev-session?email=${encodeURIComponent(email)}`)
  await page.waitForURL('**/dashboard')
}
```

Test accounts (seeded by `scripts/migrate.js`):
- `testuser1@example.com`
- `testuser2@example.com`

### Test Cases

| ID | Name | Assert |
|---|---|---|
| T-E2E-01 | Create valid request | Login user1, fill form (recipient=user2, amount=50.00, note="Dinner split"), submit → dashboard, Sent tab shows PENDING |
| T-E2E-02 | Reject amount = 0 | Fill amount=0, submit → inline error shown, no redirect |
| T-E2E-03 | Reject 3 decimal places | Fill amount=10.999 → inline error about decimals |
| T-E2E-04 | Reject self-request | Fill recipient=user1's email → inline error |
| T-E2E-05 | Incoming request visible | Login user2, Received tab → request from user1 visible as PENDING |
| T-E2E-06 | Pay a request | Login user2, click Pay → spinner → confirmation shows $50.00 → status PAID |
| T-E2E-07 | Paid reflects for sender | Login user1, Sent tab → request shows PAID |
| T-E2E-08 | Decline a request | Create request (25.00), login user2, click Decline → DECLINED, buttons gone |
| T-E2E-09 | Cancel a request | Create request (30.00), login user1, detail page, Cancel → modal → confirm → CANCELLED |
| T-E2E-10 | Expired blocked | Seed request `created_at = now() - 8 days`, login user2 → EXPIRED shown, no buttons, POST returns 409 |
| T-E2E-11 | Filter by status | Login user1, Sent tab, filter=PAID → only PAID visible |
| T-E2E-12 | Public link no auth | Visit `/request/:token/public` unauthenticated → amount + sender visible, "Log in to respond" shown |

All 12 tests must pass. All 12 must produce video recordings in `/e2e/videos/`.

---

## IMPLEMENTATION PLAN (ORDERED TASKS)

Mark each `[x]` in `tasks.md` when complete.

```
── SPEC-KIT ─────────────────────────────────────────────────────────────────
T-001  Generate /spec/spec.md
T-002  Generate /spec/plan.md
T-003  Generate /spec/tasks.md

── REPO SETUP ───────────────────────────────────────────────────────────────
T-004  Clone Lovable GitHub repo; verify all frontend files present
T-005  Restructure into monorepo: move Vite files into /frontend/ if needed
T-006  Create /api/ directory with Hono + TypeScript project setup
T-007  Write vercel.json (routes /api/* to Hono, /* to frontend/dist)
T-008  Add package.json scripts to /api and /frontend

── DATABASE ─────────────────────────────────────────────────────────────────
T-009  Set up Supabase project; save credentials to local .env (gitignored)
T-010  Write /supabase/migrations/001_create_users.sql
T-011  Write /supabase/migrations/002_create_payment_requests.sql
T-012  Write /supabase/migrations/003_rls_policies.sql
T-013  Apply migrations to Supabase cloud project
T-014  Write and apply Supabase trigger for auto-creating users on first login
T-015  Configure Supabase Auth magic link; set redirect URL to /api/auth/callback

── API ROUTES ───────────────────────────────────────────────────────────────
T-016  Write /api/lib/db.ts (Supabase client for production + pg client for Docker)
T-017  Write auth middleware (reads session cookie, validates with Supabase)
T-018  Implement POST /api/auth/magic-link
T-019  Implement GET /api/auth/callback (sets HTTP-only session cookie, redirects)
T-020  Implement GET /api/auth/me
T-021  Implement POST /api/auth/logout
T-022  Implement GET /api/auth/dev-session (DOCKER_MODE guard — 404 otherwise)
T-023  Implement POST /api/requests (decimal.js validation, 422 errors)
T-024  Implement GET /api/requests (role + status filter, display_status computed)
T-025  Implement GET /api/requests/:id (auth check, 404 guard)
T-026  Implement POST /api/requests/:id/pay (atomic UPDATE, all 409 guards)
T-027  Implement POST /api/requests/:id/decline
T-028  Implement POST /api/requests/:id/cancel
T-029  Implement GET /api/requests/:token/public (shareable_token lookup)
T-030  Add GET /api/health endpoint

── FRONTEND WIRING ──────────────────────────────────────────────────────────
T-031  Replace all stub bodies in /frontend/src/lib/api.ts with real fetch calls
T-032  Set VITE_API_URL="" in frontend .env (empty = same origin for Vercel)
T-033  Run npm run build in /frontend — must pass with zero TypeScript errors

── DOCKER ───────────────────────────────────────────────────────────────────
T-034  Write Dockerfile.api (tsc build, node dist/server.js)
T-035  Write Dockerfile.frontend (Vite dev server, host 0.0.0.0)
T-036  Write Dockerfile.migrate
T-037  Write scripts/migrate.js (SQL migrations + seed test users)
T-038  Write docker-compose.yml (db + migrate + api + frontend)
T-039  Write .env.docker and .env.example
T-040  Test: docker compose up --build → app at localhost:5173, API at localhost:4000
T-041  Test: Quick Login → session → dashboard → create request → pay flow
T-042  Test: docker compose down -v → docker compose up --build → clean fresh state

── E2E TESTS ────────────────────────────────────────────────────────────────
T-043  Write playwright.config.ts (video: 'on', chromium, baseURL from env)
T-044  Write e2e/helpers.ts (loginAs using dev-session)
T-045  Write all 12 E2E tests (T-E2E-01 through T-E2E-12)
T-046  Run full E2E suite against Docker; verify all 12 pass
T-047  Verify all 12 video recordings exist in /e2e/videos/

── CI/CD ────────────────────────────────────────────────────────────────────
T-048  Write .github/workflows/ci.yml (lint + typecheck + E2E on every push/PR)
T-049  Write .github/workflows/deploy.yml (vercel --prod on merge to main)
T-050  Run vercel link locally; note VERCEL_ORG_ID and VERCEL_PROJECT_ID
T-051  Add VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID to GitHub Secrets
T-052  Add all Supabase vars to Vercel dashboard environment variables
T-053  Push to main; verify CI passes in GitHub Actions
T-054  Verify Vercel deployment succeeded; test live public URL

── DOCUMENTATION ────────────────────────────────────────────────────────────
T-055  Write README.md (all required sections below)
T-056  Run E2E suite against production Vercel URL; verify all 12 pass
T-057  Final check: all spec.md acceptance criteria met; tasks.md fully marked [x]
```

---

## README REQUIREMENTS

```markdown
## Live Demo
https://payrequest.vercel.app

## Run Locally with Docker
Prerequisites: Docker Desktop installed and running.
\`\`\`bash
git clone https://github.com/your-username/payrequest
cd payrequest
docker compose up --build
\`\`\`
Open http://localhost:5173
No email setup needed — use the Quick Login buttons on the login page.
Reset database: docker compose down -v && docker compose up --build

## Run E2E Tests
\`\`\`bash
# Against Docker (recommended for local)
docker compose up --build -d
npx playwright test
# Videos saved to /e2e/videos/

# Against production
PLAYWRIGHT_BASE_URL=https://payrequest.vercel.app npx playwright test
\`\`\`

## Tech Stack
- Frontend: React + Vite + React Router + Tailwind CSS + shadcn/ui
- API: Node.js + Hono (serverless on Vercel, Node.js server in Docker)
- Database: Supabase (PostgreSQL)
- Auth: Supabase magic link
- Deployment: Vercel (frontend + API, single project, one URL)
- E2E: Playwright with video recording
- CI/CD: GitHub Actions → Vercel

## AI Tools Used
- Lovable: Frontend scaffolding (React + Vite + React Router)
- Claude Code: API, Docker, CI/CD, E2E tests, integration

## Spec-Kit Process
Built following GitHub Spec-Kit workflow.
See /spec/spec.md, /spec/plan.md, /spec/tasks.md
```

---

## SUCCESS CRITERIA

**Spec-Kit**
- [ ] `/spec/spec.md` detailed enough for a PM or AI to implement without questions
- [ ] `/spec/plan.md` documents all architecture decisions
- [ ] `/spec/tasks.md` all tasks marked `[x]`

**Functionality**
- [ ] Magic link login works on production Vercel URL
- [ ] Quick Login buttons work in Docker
- [ ] Create request with full client + server validation
- [ ] Dashboard: sent + received tabs, filter, search
- [ ] Pay request: 2500ms frontend spinner + atomic backend update + confirmation
- [ ] Decline and cancel work correctly
- [ ] Expired requests: EXPIRED shown, all actions blocked
- [ ] All money: `numeric(12,2)` DB, string API, `decimal.js` arithmetic, never float

**Docker**
- [ ] `docker compose up --build` → full stack at localhost:5173, zero manual steps
- [ ] Quick Login works in Docker mode
- [ ] `docker compose down -v && docker compose up --build` → clean fresh state

**CI/CD**
- [ ] Push to any branch → lint + typecheck in GitHub Actions
- [ ] PR to main → lint + typecheck + E2E + video artifacts uploaded
- [ ] Merge to main → auto-deploys to Vercel
- [ ] Pipeline visible and green in GitHub Actions tab of public repo

**E2E**
- [ ] All 12 tests pass against Docker
- [ ] All 12 tests pass against production Vercel URL
- [ ] All 12 video recordings in `/e2e/videos/`

**Documentation**
- [ ] README: live URL, Docker quickstart, E2E commands, CI/CD explanation, tech stack, AI tools, Spec-Kit process

---

## EXPLICIT ASSUMPTIONS

Document all in `spec.md`:

1. Phone recipient matching is by email primarily. Phone stored and matched when user has phone on profile.
2. No real payment processing — 2500ms delay is frontend UI only; backend responds immediately.
3. No email/push notifications — recipients discover requests by logging in.
4. `EXPIRED` is computed on read. DB stores `PENDING` for unacted expired requests. No cron job needed.
5. `GET /api/auth/dev-session` returns 404 unless `DOCKER_MODE=true` — enforced in route handler.
6. Amount inputs `"50"`, `"50.0"`, `"50.00"` all accepted — normalized to 2 decimal places via `decimal.js`.
7. Users auto-created on first Supabase login via DB trigger. Docker: seeded by migrate script.
8. In Vercel production: `VITE_API_URL=""` (empty string) — frontend and API share the same origin, no CORS needed.
9. In Docker: `VITE_API_URL=http://localhost:4000` — separate ports, CORS enabled in Hono.
10. Public request URLs use `shareable_token` UUID column, not `id`, to avoid exposing internal identifiers.
11. Session managed via HTTP-only cookie set by Hono after Supabase Auth callback. Never stored in localStorage.
12. This is a prototype assignment. Vercel free tier is appropriate — explicitly listed in the assignment requirements.

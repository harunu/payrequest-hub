# PayRequest Hub — Architecture and Implementation Plan

## Monorepo Structure

```
payrequest-hub/
├── frontend/                    # React + Vite SPA
│   ├── src/
│   │   ├── components/          # Reusable UI components (shadcn/ui)
│   │   ├── context/             # React context (auth, etc.)
│   │   ├── hooks/               # Custom React hooks
│   │   ├── lib/
│   │   │   ├── api.ts           # Fetch wrapper for all API calls
│   │   │   └── utils.ts         # Tailwind cn() helper
│   │   ├── pages/               # Route-level page components
│   │   ├── types/               # TypeScript type definitions
│   │   └── main.tsx             # Entry point
│   ├── public/                  # Static assets
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   ├── .env                     # VITE_API_URL= (empty for Vercel same-origin)
│   └── .env.development         # VITE_API_URL=http://localhost:4000
│
├── api/                         # Hono Node.js API
│   ├── src/
│   │   ├── types/index.ts       # Shared TypeScript types
│   │   ├── lib/
│   │   │   ├── db.ts            # pg Pool + query helpers
│   │   │   ├── decimal.ts       # decimal.js wrappers
│   │   │   ├── validators.ts    # Email/phone validation
│   │   │   ├── supabase.ts      # Supabase client(s)
│   │   │   └── formatRequest.ts # DB row -> API response shape
│   │   ├── middleware/
│   │   │   └── auth.ts          # requireAuth middleware + cookie helpers
│   │   ├── routes/
│   │   │   ├── auth.ts          # /api/auth/*
│   │   │   ├── requests.ts      # /api/requests/*
│   │   │   └── public.ts        # /api/requests/:token/public (no auth)
│   │   ├── index.ts             # Hono app (used by both Vercel and Docker)
│   │   └── server.ts            # Node.js server entry (Docker only)
│   ├── index.ts                 # Vercel serverless function entry point
│   ├── package.json
│   └── tsconfig.json
│
├── supabase/
│   └── migrations/
│       ├── 001_create_users.sql
│       ├── 002_create_payment_requests.sql
│       ├── 003_rls_policies.sql         # Supabase production only
│       └── 004_supabase_trigger.sql     # Supabase production only
│
├── scripts/
│   └── migrate.js               # Docker migration runner (Node.js ESM)
│
├── e2e/
│   ├── helpers.ts               # loginAs() + test user constants
│   └── payment-requests.spec.ts # 12 Playwright E2E tests
│
├── .github/
│   └── workflows/
│       ├── ci.yml               # Lint, type-check, E2E on every push
│       └── deploy.yml           # Deploy to Vercel on main push
│
├── Dockerfile.api
├── Dockerfile.frontend
├── Dockerfile.migrate
├── docker-compose.yml
├── vercel.json
├── playwright.config.ts
├── .env.example
├── .env.docker
└── README.md
```

## Tech Stack with Justifications

| Layer | Technology | Justification |
|-------|-----------|---------------|
| Frontend framework | React 18 + Vite | Lovable generates React; Vite is fast for development |
| Styling | Tailwind CSS + shadcn/ui | Lovable uses these; consistent component library |
| API framework | Hono | Tiny, fast, runs on Vercel Edge/Node/Deno without changes |
| API language | TypeScript (Node.js 20) | Type safety, modern ESM, Vercel native |
| Database | PostgreSQL 15 | Relational, ACID, NUMERIC type for money |
| ORM/Query | pg (node-postgres) | Lightweight, no magic, easy parameterized queries |
| Auth | Supabase Magic Link + HTTP-only cookie | No password storage; cookie beats localStorage for XSS |
| Money math | decimal.js | Exact decimal arithmetic; never native float |
| Containerization | Docker Compose | Reproducible local dev; matches prod schema |
| E2E testing | Playwright | Real browser, video recording, CI-friendly |
| CI | GitHub Actions | Free, well-integrated, parallel jobs |
| Deployment | Vercel | Zero-config Next.js/static + serverless functions |

## Database Schema (DDL)

See `/supabase/migrations/` for full DDL. Key design decisions:
- `expires_at` is a GENERATED ALWAYS column (computed from `created_at + 7 days`) — no cron job needed
- `shareable_token` defaults to `gen_random_uuid()::text` — URL-safe, opaque, unguessable
- `CONSTRAINT has_recipient` ensures at least one of email/phone is set
- RLS policies (migration 003) applied in Supabase production; bypassed in Docker via service-level API

## Auth Approach

### Production (Supabase)
1. User enters email → POST /api/auth/magic-link → Supabase sends OTP email
2. User clicks link → lands on GET /api/auth/callback (HTML shim)
3. Shim extracts access_token from URL fragment, POSTs to /api/auth/token
4. Server validates token with `supabase.auth.getUser()`, sets HTTP-only cookie
5. All subsequent requests carry the cookie; middleware validates it with Supabase

### Docker (Dev)
1. User clicks "Quick Login" → GET /api/auth/dev-session?email=testuser1@example.com
2. Server looks up user in DB, creates signed JWT (HS256) with SESSION_SECRET
3. JWT is set as HTTP-only cookie
4. Middleware validates JWT locally with `jose.jwtVerify()` — no Supabase needed

## Docker Architecture

```
Browser (localhost:5173)
    |
    | HTTP
    v
frontend container (Node 20-alpine, port 5173)
    |
    | VITE_API_URL=http://localhost:4000
    | (browser makes requests directly to API)
    v
api container (Node 20-alpine, port 4000)
    |
    | DATABASE_URL=postgres://payrequest:payrequest@db:5432/payrequest
    v
db container (postgres:15-alpine, port 5432)

migrate container (runs once, then exits)
    - Runs 001 and 002 migrations
    - Seeds test users
    - Depends on: db (healthy)
    - api depends_on: migrate (completed_successfully)
```

## CI/CD Pipeline Design

### ci.yml (every push)
1. **lint-typecheck** job:
   - `cd frontend && npm ci && npm run build` (catches TS errors + build failures)
   - `cd api && npm ci && npm run type-check`
2. **e2e** job (needs lint-typecheck):
   - Spins up PostgreSQL 15 as a service
   - Runs migrations via `node scripts/migrate.js`
   - Builds and starts API in background
   - Builds and starts frontend preview in background
   - Waits for both with `wait-on`
   - Runs Playwright tests
   - Uploads video artifacts on success or failure

### deploy.yml (main branch push)
- Deploys to Vercel using `vercel --prod`
- Requires VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID secrets

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| DATABASE_URL | Yes (Docker/CI) | PostgreSQL connection string |
| SUPABASE_URL | Yes (Vercel) | Supabase project URL |
| SUPABASE_ANON_KEY | Yes (Vercel) | Supabase anonymous/publishable key |
| SUPABASE_SERVICE_ROLE_KEY | Yes (Vercel admin ops) | Supabase service role key |
| SESSION_SECRET | Yes | 32+ char secret for JWT signing (Docker) |
| DOCKER_MODE | No | Set "true" to use JWT sessions instead of Supabase |
| NODE_ENV | No | "production" enables Secure cookie flag |
| PORT | No | API port (default 4000) |
| FRONTEND_URL | No | Used for CORS origin (default http://localhost:5173) |
| VITE_API_URL | No | Empty string in Vercel (same-origin), http://localhost:4000 in Docker |
| VITE_DOCKER_MODE | No | Passed to frontend for conditional UI behavior |

## Deployment Approach

Single Vercel project with:
- `buildCommand`: builds the frontend into `frontend/dist/`
- `outputDirectory`: `frontend/dist` served as static files
- `functions`: `api/index.ts` served as serverless function at `/api`
- `rewrites`: all `/api/*` traffic routed to `/api` function

Database in production: Supabase PostgreSQL (already provisioned).
Migrations applied manually with `npx supabase db push` or via Supabase Studio.

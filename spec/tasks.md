# PayRequest Hub — Task List

## Infrastructure & Setup

- [x] T-001: Create monorepo structure (move frontend files into /frontend)
- [x] T-002: Create /api directory with package.json and tsconfig.json
- [x] T-003: Create /supabase/migrations directory
- [x] T-004: Create /scripts directory with migrate.js
- [x] T-005: Create Dockerfile.api
- [x] T-006: Create Dockerfile.frontend
- [x] T-007: Create Dockerfile.migrate
- [x] T-008: Create docker-compose.yml with db, migrate, api, frontend services
- [x] T-009: Create .env.example with all required variables documented
- [x] T-010: Create .env.docker for local Docker development

## Database

- [x] T-011: Write 001_create_users.sql migration (users table with pgcrypto)
- [x] T-012: Write 002_create_payment_requests.sql (payment_requests table with all constraints, indexes, GENERATED expires_at)
- [x] T-013: Write 003_rls_policies.sql (RLS for Supabase production)
- [x] T-014: Write 004_supabase_trigger.sql (auto-create user on Supabase auth)
- [x] T-015: Write scripts/migrate.js (runs 001+002, seeds test users, transactional)

## API — Types and Lib

- [x] T-016: Create api/src/types/index.ts (PaymentRequest, AuthUser, SessionUser, etc.)
- [x] T-017: Create api/src/lib/db.ts (pg Pool, query(), queryOne() helpers)
- [x] T-018: Create api/src/lib/decimal.ts (parseAmount, formatAmount, validateAmount using decimal.js)
- [x] T-019: Create api/src/lib/validators.ts (isValidEmail, isValidPhone, isValidContact, contactToFields)
- [x] T-020: Create api/src/lib/supabase.ts (anon client + admin client factory)
- [x] T-021: Create api/src/lib/formatRequest.ts (DB row -> PaymentRequest API shape with display_status)

## API — Middleware

- [x] T-022: Create api/src/middleware/auth.ts (requireAuth middleware supporting Docker JWT and Supabase modes)
- [x] T-023: Implement setSessionCookie() with HttpOnly, SameSite=Lax, Secure in production
- [x] T-024: Implement clearSessionCookie() for logout

## API — Auth Routes

- [x] T-025: POST /api/auth/magic-link (validates email, calls Supabase OTP in prod, no-op in Docker)
- [x] T-026: GET /api/auth/callback (HTML shim to extract token from URL fragment)
- [x] T-027: POST /api/auth/token (validate Supabase access_token, set session cookie)
- [x] T-028: GET /api/auth/me (validate session cookie, return user object)
- [x] T-029: POST /api/auth/logout (clear session cookie)
- [x] T-030: GET /api/auth/dev-session (Docker mode only: sign JWT for test user by email)

## API — Request Routes

- [x] T-031: POST /api/requests (create request with full validation: contact, amount, note, self-request)
- [x] T-032: GET /api/requests?role=sent|received&status=... (list with optional status filter)
- [x] T-033: GET /api/requests/:id (single request, verify user is sender or recipient)
- [x] T-034: POST /api/requests/:id/pay (recipient only, PENDING+not-expired guard, 409 on conflict)
- [x] T-035: POST /api/requests/:id/decline (recipient only, PENDING+not-expired guard)
- [x] T-036: POST /api/requests/:id/cancel (sender only, PENDING guard)

## API — Public Routes

- [x] T-037: GET /api/requests/:token/public (no auth, lookup by shareable_token, return safe subset)

## API — App Entry Points

- [x] T-038: Create api/src/index.ts (Hono app with CORS, routes, basePath /api)
- [x] T-039: Create api/src/server.ts (Node.js serve() for Docker)
- [x] T-040: Create api/index.ts (Vercel serverless function entry point)

## Frontend

- [x] T-041: Replace frontend/src/lib/api.ts stub with real fetch calls to backend
- [x] T-042: Create frontend/.env (VITE_API_URL= empty for Vercel same-origin)
- [x] T-043: Create frontend/.env.development (VITE_API_URL=http://localhost:4000)

## Deployment

- [x] T-044: Create vercel.json (buildCommand, outputDirectory, rewrites, functions)
- [x] T-045: Update root .gitignore (node_modules, dist, .env files, playwright artifacts)

## Spec & Documentation

- [x] T-046: Write spec/spec.md (feature overview, acceptance criteria, data model, API contract, state diagram)
- [x] T-047: Write spec/plan.md (architecture, tech stack, Docker design, CI/CD, env vars)
- [x] T-048: Write spec/tasks.md (this file)
- [x] T-049: Update README.md (Docker quick start, E2E instructions, deploy guide)

## E2E Tests

- [x] T-050: Create playwright.config.ts
- [x] T-051: Create e2e/helpers.ts (loginAs, test user constants)
- [x] T-052: Write T-E2E-01: Create valid request test
- [x] T-053: Write T-E2E-02: Reject amount = 0 test
- [x] T-054: Write T-E2E-03: Reject 3 decimal places test
- [x] T-055: Write T-E2E-04: Reject self-request test
- [x] T-056: Write T-E2E-05: Incoming request visible to recipient test
- [x] T-057: Write T-E2E-06: Pay a request test
- [x] T-058: Write T-E2E-07: Paid reflects for sender test
- [x] T-059: Write T-E2E-08: Decline a request test
- [x] T-060: Write T-E2E-09: Cancel a request test
- [x] T-061: Write T-E2E-10: Expired requests blocked test
- [x] T-062: Write T-E2E-11: Filter by status test
- [x] T-063: Write T-E2E-12: Public link without auth test

## CI/CD

- [x] T-064: Create .github/workflows/ci.yml (lint+typecheck + E2E jobs)
- [x] T-065: Create .github/workflows/deploy.yml (Vercel deployment on main)

## Remaining (Phase 2+)

- [ ] T-066: Run E2E tests against live Docker stack and fix any failures
- [ ] T-067: Configure Vercel project (link repo, set env vars)
- [ ] T-068: Apply Supabase migrations to production (supabase db push)
- [ ] T-069: Test magic link auth end-to-end in production
- [ ] T-070: Configure custom domain on Vercel
- [ ] T-071: Add phone-based recipient lookup (requires phone number in user profile)
- [ ] T-072: Add real payment gateway integration (Stripe, etc.)
- [ ] T-073: Add email notifications when request is paid/declined
- [ ] T-074: Add pagination to GET /api/requests
- [ ] T-075: Add admin dashboard for monitoring
- [ ] T-076: Encrypt sensitive data at rest
- [ ] T-077: Add rate limiting to magic-link endpoint
- [ ] T-078: Add request amount editing before payment
- [ ] T-079: Add multi-currency support
- [ ] T-080: Add Telegram/SMS notification option

# Deployment Guide

> Step-by-step instructions for deploying PayRequest Hub to Vercel with Supabase.

---

## Quick Reference

| Item | Value |
|---|---|
| GitHub repo | https://github.com/harunu/payrequest-hub |
| Supabase dashboard | https://supabase.com/dashboard/project/sxmgxdapctuksbovlplg |
| Supabase URL | `https://sxmgxdapctuksbovlplg.supabase.co` |
| Supabase anon key | `sb_publishable_8NX-nkKrZvP3hMP5giMXtA_iDdB0C85` |
| Local frontend | http://localhost:8080 |
| Local API health | http://localhost:4000/api/health |

---

## Step 1 — Get your Supabase keys

1. Go to your [Supabase dashboard](https://supabase.com/dashboard/project/sxmgxdapctuksbovlplg)
2. In the left sidebar click **Settings** (gear icon) → **Data API**
3. Scroll to **Project API keys** — copy the `service_role` key (click **Reveal**)

---

## Step 2 — Get your Supabase Database URL

1. In the Supabase sidebar click **Settings** → **Database**
2. Scroll to **Connection string** → select the **Transaction** tab (port 6543)
3. Copy the string — it looks like:
   ```
   postgresql://postgres.sxmgxdapctuksbovlplg:[YOUR-PASSWORD]@aws-0-eu-central-1.pooler.supabase.com:6543/postgres
   ```
4. Replace `[YOUR-PASSWORD]` with your database password
   - Forgot it? Settings → Database → scroll to **Database password** → **Reset database password**

> **Must use Transaction pooler (port 6543)**, not Direct connection (port 5432). Vercel serverless functions cannot hold persistent connections.

---

## Step 3 — Deploy to Vercel

### 3a. Import your repo

1. Go to [vercel.com/new](https://vercel.com/new) and import **payrequest-hub**
2. Leave Framework Preset and Root Directory as detected
3. Leave Build and Output settings as defaults — `vercel.json` handles them

### 3b. Add Environment Variables

| Name | Value |
|---|---|
| `DATABASE_URL` | _(Transaction pooler URL from Step 2)_ |
| `SUPABASE_URL` | `https://sxmgxdapctuksbovlplg.supabase.co` |
| `SUPABASE_ANON_KEY` | `sb_publishable_8NX-nkKrZvP3hMP5giMXtA_iDdB0C85` |
| `SUPABASE_SERVICE_ROLE_KEY` | _(service_role key from Step 1)_ |
| `SESSION_SECRET` | _(run `openssl rand -base64 32` and paste output)_ |
| `DOCKER_MODE` | `false` |
| `VITE_API_URL` | _(leave completely empty)_ |
| `VITE_DOCKER_MODE` | `false` |

### 3c. Deploy

Click **Deploy**. After ~2 minutes you'll get a URL like `https://payrequest-hub-abc123.vercel.app`.
**Copy this URL** — you need it in Steps 4 and 5.

---

## Step 4 — Add FRONTEND_URL to Vercel

Now that you have your production URL, set it so CORS and shareable links work:

1. Vercel project → **Settings** → **Environment Variables** → **Add New**

| Name | Value |
|---|---|
| `FRONTEND_URL` | `https://payrequest-hub-abc123.vercel.app` _(your actual URL)_ |

2. **Deployments** tab → three-dot menu on latest → **Redeploy**

---

## Step 5 — Configure Supabase Auth

Do this once after you have your production URL.

1. Go to your [Supabase dashboard](https://supabase.com/dashboard/project/sxmgxdapctuksbovlplg)
2. Left sidebar → **Authentication** → **URL Configuration**
3. Set **Site URL**:
   ```
   https://payrequest-hub-abc123.vercel.app
   ```
4. Under **Redirect URLs** → **Add URL**:
   ```
   https://payrequest-hub-abc123.vercel.app/api/auth/callback
   ```
5. Click **Save**

---

## Step 6 — GitHub Actions CI/CD

### Setup (already configured)

Vercel's GitHub auto-deploy is **disabled**. Deployments are triggered exclusively via GitHub Actions:

- **`ci.yml`** — runs on every push to any branch: lint, type-check, E2E tests. No secrets needed.
- **`deploy.yml`** — runs on push to `main` only: deploys to Vercel. Requires 3 secrets.

### Required GitHub secrets

Go to [GitHub repo → Settings → Secrets → Actions](https://github.com/harunu/payrequest-hub/settings/secrets/actions):

| Secret | Where to find it |
|---|---|
| `VERCEL_TOKEN` | [vercel.com/account/tokens](https://vercel.com/account/tokens) → **Create Token** |
| `VERCEL_PROJECT_ID` | Vercel project → **Settings** → scroll to bottom → **Project ID** |
| `VERCEL_ORG_ID` | [vercel.com/account](https://vercel.com/account) → scroll to bottom → **Team ID** (or personal account ID) |

---

## Step 7 — Run Locally with Docker

No local installs needed — only Docker Desktop.

```bash
cd /Users/harunugur/Documents/GitHub/payrequest-hub
docker compose up --build
```

| URL | What it is |
|---|---|
| http://localhost:8080 | Frontend |
| http://localhost:4000/api/health | API health check |

- Use the **Quick Login** buttons — no email setup needed in Docker mode
- Reset database: `docker compose down -v && docker compose up --build`

---

## Step 8 — Run E2E Tests (Docker)

All tests run inside Docker — no local Node.js or Playwright install needed.

```bash
# Stack must be running first
docker compose up --build -d

# Run all 12 tests (videos exported to e2e/videos/)
docker compose --profile test run --rm playwright

# Rebuild test image after changing e2e/ files
docker compose build playwright && docker compose --profile test run --rm playwright
```

---

## Notes

- **Magic link login** only works in production (Vercel) where Supabase can send real emails. In Docker, always use the Quick Login buttons.
- **VITE_API_URL** must be left **empty** on Vercel — frontend and API share the same domain.
- **DOCKER_MODE=false** on Vercel disables the dev-session endpoint and enables Supabase JWT auth.
- **DATABASE_URL** must use the **Transaction pooler** (port 6543), not Direct (port 5432).
- **Service Role Key** and **DATABASE_URL** are secrets — never commit them to git.

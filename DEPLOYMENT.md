# Deployment Guide

> Step-by-step instructions for deploying PayRequest Hub to Vercel with Supabase.

---

## Step 1 — Get your Supabase Service Role Key

Supabase recently moved API keys to a new location. Follow these exact steps:

1. Go to your Supabase dashboard: https://supabase.com/dashboard/project/sxmgxdapctuksbovlplg
2. In the **left sidebar**, click **Settings** (gear icon, near the bottom)
3. In the Settings submenu, click **Data API**
4. Scroll down to the section called **Project API keys**
5. You will see two keys:
   - `anon` / `public` — already in your `.env.example`
   - `service_role` — click **Reveal** and copy this one
6. Save it somewhere safe — you'll paste it into Vercel in Step 3

---

## Step 2 — Get your Supabase Database URL

The API connects directly to PostgreSQL (for payment request data). You need the connection string:

1. In the Supabase sidebar, click **Settings** → **Database**
2. Scroll down to **Connection string**
3. Select the **Transaction** tab (port 6543 — required for Vercel serverless)
4. Copy the connection string. It looks like:
   ```
   postgresql://postgres.sxmgxdapctuksbovlplg:[YOUR-PASSWORD]@aws-0-eu-central-1.pooler.supabase.com:6543/postgres
   ```
5. Replace `[YOUR-PASSWORD]` with your Supabase database password
   - If you don't remember it: Settings → Database → scroll to **Database password** → click **Reset database password**
6. Save the full connection string — you'll paste it into Vercel in Step 3

---

## Step 3 — Add Auth Redirect URLs in Supabase

1. In the left sidebar, click **Authentication**
2. Click **URL Configuration**
3. Under **Redirect URLs**, click **Add URL** and add:
   ```
   http://localhost:4000/api/auth/callback
   ```
4. Click **Save**
5. You will add your Vercel URL here again after Step 4

---

## Step 4 — Create and Configure a Vercel Project

### 4a. Import your repo

1. Go to: https://vercel.com/new
2. If prompted, log in with GitHub
3. You will see a list of your GitHub repos — find **payrequest-hub** and click **Import**

### 4b. Configure before deploying

On the configuration screen you will see sections: Framework Preset, Root Directory, Build Settings, Environment Variables.

- **Framework Preset:** leave as detected (Vite or Other)
- **Root Directory:** leave as `/` (the repo root)
- **Build and Output settings:** leave as defaults — `vercel.json` already handles this

### 4c. Add Environment Variables

Scroll to the **Environment Variables** section and add these one by one.
Click **Add** after each one:

| Name | Value |
|---|---|
| `DATABASE_URL` | _(the Transaction pooler connection string from Step 2)_ |
| `SUPABASE_URL` | `https://sxmgxdapctuksbovlplg.supabase.co` |
| `SUPABASE_ANON_KEY` | `sb_publishable_8NX-nkKrZvP3hMP5giMXtA_iDdB0C85` |
| `SUPABASE_SERVICE_ROLE_KEY` | _(the service_role key you copied in Step 1)_ |
| `SESSION_SECRET` | _(open Terminal and run `openssl rand -base64 32`, paste the output)_ |
| `DOCKER_MODE` | `false` |
| `VITE_API_URL` | _(leave completely empty — do not type anything)_ |
| `VITE_DOCKER_MODE` | `false` |

> **Note:** `FRONTEND_URL` is not needed yet — Vercel sets its own `VERCEL_URL` automatically for the first deploy. You will add `FRONTEND_URL` in Step 5 once you have a stable production URL.

### 4d. Deploy

Click **Deploy**. Vercel will build and deploy — this takes about 2 minutes.
When done, you will see a URL like: `https://payrequest-hub-abc123.vercel.app`
**Copy this URL** — you need it in Steps 5 and 6.

---

## Step 5 — Set FRONTEND_URL in Vercel and Redeploy

Now that you have your Vercel URL, add it as an env var so CORS and shareable links work correctly:

1. Go to your Vercel project → **Settings** → **Environment Variables**
2. Click **Add New** and add:

| Name | Value |
|---|---|
| `FRONTEND_URL` | `https://payrequest-hub-abc123.vercel.app` _(your actual URL)_ |

3. Click **Save**
4. Go to the **Deployments** tab → click the three-dot menu on the latest deployment → **Redeploy**

> `FRONTEND_URL` is used by the API for CORS headers (allowing browser requests) and for generating shareable payment links. Without it the first deploy works, but shareable link URLs will be wrong until you set it.

---

## Step 6 — Finish Supabase Auth Configuration

1. Go to your project: https://supabase.com/dashboard/project/sxmgxdapctuksbovlplg
2. Left sidebar → **Authentication** → **URL Configuration**
3. Set **Site URL** to your Vercel URL:
   ```
   https://payrequest-hub-abc123.vercel.app
   ```
   _(replace with your actual URL)_
4. Under **Redirect URLs**, click **Add URL** and add:
   ```
   https://payrequest-hub-abc123.vercel.app/api/auth/callback
   ```
5. Click **Save**

---

## Step 7 — Set up GitHub Secrets for Auto-Deploy (CI/CD)

Every time you push to `main`, GitHub Actions will automatically deploy to Vercel.
You need to give GitHub three secret values from Vercel.

### 7a. Get your Vercel Token

1. Go to: https://vercel.com/account/tokens
2. Click **Create Token**
3. Give it a name (e.g. `github-actions`) and click **Create**
4. Copy the token — you only see it once

### 7b. Get your Vercel Org ID and Project ID

1. Go to your Vercel project settings:
   `https://vercel.com/[your-username]/payrequest-hub/settings`
2. Scroll to the bottom of the **General** tab
3. Copy **Project ID**
4. Go to your account/team settings at https://vercel.com/account
   and copy **Team ID** (or your personal account ID if no team)

### 7c. Add secrets to GitHub

1. Go to: https://github.com/harunu/payrequest-hub/settings/secrets/actions
2. Click **New repository secret** three times, adding:

| Secret Name | Value |
|---|---|
| `VERCEL_TOKEN` | _(from Step 7a)_ |
| `VERCEL_PROJECT_ID` | _(from Step 7b)_ |
| `VERCEL_ORG_ID` | _(Team ID or account ID from Step 7b)_ |

---

## Step 8 — Run Locally with Docker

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

## Step 9 — Run E2E Tests (Docker)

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
- **VITE_API_URL** must be left **empty** on Vercel (frontend and API share the same domain). It is only used in Docker to distinguish the API endpoint.
- **DOCKER_MODE=false** on Vercel disables the dev-session endpoint and enables Supabase JWT auth.
- **DATABASE_URL** must use the **Transaction pooler** (port 6543), not the Direct connection (port 5432). Serverless functions cannot hold persistent connections.
- **Service Role Key** and **DATABASE_URL** are secrets — never commit them to git.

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
| Run E2E tests | `docker compose --profile test run --rm playwright` |

# Deployment Guide

> Step-by-step instructions for deploying PayRequest Hub to Vercel with Supabase.

---

## Step 1 — Get your Supabase Service Role Key

1. Go to: https://supabase.com/dashboard/project/sxmgxdapctuksbovlplg/settings/api
2. Scroll to **Project API keys**
3. Click **Reveal** next to the `service_role` key and copy it
4. Keep it safe — you'll need it in Step 3

---

## Step 2 — Add Auth Redirect URLs in Supabase

1. Go to: https://supabase.com/dashboard/project/sxmgxdapctuksbovlplg/auth/url-configuration
2. Under **Redirect URLs**, click **Add URL**
3. Add: `http://localhost:4000/api/auth/callback`
4. Click **Save**
5. Come back here after Step 4 to add your Vercel URL

---

## Step 3 — Create a Vercel Project

1. Go to: https://vercel.com/new
2. Click **Import Git Repository**
3. Find `harunu/payrequest-hub` and click **Import**
4. **Do NOT click Deploy yet** — scroll to **Environment Variables** first
5. Add the following variables:

| Name | Value |
|---|---|
| `SUPABASE_URL` | `https://sxmgxdapctuksbovlplg.supabase.co` |
| `SUPABASE_ANON_KEY` | `sb_publishable_8NX-nkKrZvP3hMP5giMXtA_iDdB0C85` |
| `SUPABASE_SERVICE_ROLE_KEY` | _(copied in Step 1)_ |
| `SESSION_SECRET` | _(random 32+ char string — generate with: `openssl rand -base64 32`)_ |
| `DOCKER_MODE` | `false` |
| `VITE_API_URL` | _(leave blank — empty string, same origin on Vercel)_ |
| `VITE_DOCKER_MODE` | `false` |

6. Click **Deploy**
7. Note the URL Vercel gives you (e.g. `https://payrequest-hub.vercel.app`)

---

## Step 4 — Finish Supabase Auth Configuration

After deploy, go back to Supabase:

1. Go to: https://supabase.com/dashboard/project/sxmgxdapctuksbovlplg/auth/url-configuration
2. Set **Site URL** to your Vercel URL (e.g. `https://payrequest-hub.vercel.app`)
3. Under **Redirect URLs**, add: `https://payrequest-hub.vercel.app/api/auth/callback`
4. Click **Save**

---

## Step 5 — Add GitHub Secrets for CI/CD

This enables automatic deployment to Vercel on every push to `main`.

1. Go to: https://github.com/harunu/payrequest-hub/settings/secrets/actions
2. Click **New repository secret** for each of these:

| Secret Name | Where to Find It |
|---|---|
| `VERCEL_TOKEN` | vercel.com → Settings → Tokens → Create Token |
| `VERCEL_ORG_ID` | vercel.com → Account Settings → General → Team ID |
| `VERCEL_PROJECT_ID` | vercel.com → your project → Settings → General → Project ID |

---

## Step 6 — Run Locally with Docker

No local installs needed — only Docker Desktop.

```bash
cd /Users/harunugur/Documents/GitHub/payrequest-hub
docker compose up --build
```

- Frontend: http://localhost:5173
- API: http://localhost:4000/api/health
- Use the **Quick Login** buttons — no email needed in Docker mode
- Reset database: `docker compose down -v && docker compose up --build`

---

## Notes

- **Vercel-Supabase platform integration:** Skip it. Your Supabase project already exists independently. Manually adding env vars (Step 3) is simpler and gives you full control.
- **Magic link login** only works in production (Vercel) where Supabase can send emails. In Docker, use Quick Login instead.
- **Service Role Key** is secret — never commit it to git. It's only used server-side in the API.
- **VITE_API_URL** must be an empty string `""` on Vercel (frontend and API share the same domain). It's only set to `http://localhost:4000` in Docker.

---

## Quick Reference — Project Info

| Item | Value |
|---|---|
| GitHub repo | https://github.com/harunu/payrequest-hub |
| Supabase project | https://sxmgxdapctuksbovlplg.supabase.co |
| Supabase project ref | `sxmgxdapctuksbovlplg` |
| Local frontend | http://localhost:5173 |
| Local API | http://localhost:4000 |

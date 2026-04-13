import { Hono } from "hono"
import { SignJWT } from "jose"
import { query, queryOne } from "../lib/db.js"
import { setSessionCookie, clearSessionCookie } from "../middleware/auth.js"
import type { SessionUser } from "../types/index.js"

export const authRoutes = new Hono()
const DOCKER_MODE = process.env.DOCKER_MODE === "true"

// POST /api/auth/magic-link
authRoutes.post("/magic-link", async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const { email } = body as { email?: string }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return c.json({ error: "Invalid email" }, 422)
  }

  if (DOCKER_MODE) {
    return c.json({ message: "Magic link sent (Docker mode: use Quick Login instead)" }, 201)
  }

  try {
    const { supabase } = await import("../lib/supabase.js")
    const frontendUrl = process.env.FRONTEND_URL ?? ""
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${frontendUrl}/api/auth/callback` },
    })
    if (error) {
      console.error("Supabase signInWithOtp error:", error.message)
      return c.json({ error: "Failed to send magic link", details: error.message }, 500)
    }
    return c.json({ message: "Magic link sent" }, 201)
  } catch (err) {
    console.error("Magic link error:", err)
    return c.json({ error: "Failed to send magic link" }, 500)
  }
})

// GET /api/auth/callback — HTML shim that reads fragment and posts token to /api/auth/token
authRoutes.get("/callback", (c) => {
  const html = `<!DOCTYPE html>
<html>
<head><title>Signing in...</title></head>
<body>
<script>
  (async function() {
    const hash = window.location.hash.substring(1)
    const params = new URLSearchParams(hash)
    const access_token = params.get('access_token')
    const code = new URLSearchParams(window.location.search).get('code')

    try {
      if (access_token) {
        const res = await fetch('/api/auth/token', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ access_token }),
          credentials: 'include'
        })
        if (res.ok) { window.location.replace('/dashboard'); return }
      }
      if (code) {
        const res = await fetch('/api/auth/exchange', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ code }),
          credentials: 'include'
        })
        if (res.ok) { window.location.replace('/dashboard'); return }
      }
      window.location.replace('/login?error=auth_failed')
    } catch(e) {
      window.location.replace('/login?error=auth_failed')
    }
  })()
</script>
<p>Signing in, please wait...</p>
</body>
</html>`
  return c.html(html)
})

// POST /api/auth/exchange — PKCE code → session (new Supabase default flow)
authRoutes.post("/exchange", async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const { code } = body as { code?: string }
  if (!code) return c.json({ error: "Missing code" }, 400)

  try {
    const { supabase } = await import("../lib/supabase.js")
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (error || !data.session) return c.json({ error: "Invalid code" }, 401)
    setSessionCookie(c, data.session.access_token)
    return c.json({ ok: true })
  } catch (err) {
    console.error("Code exchange error:", err)
    return c.json({ error: "Exchange failed" }, 500)
  }
})

// POST /api/auth/token — validates Supabase access_token, sets cookie
authRoutes.post("/token", async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const { access_token } = body as { access_token?: string }
  if (!access_token) return c.json({ error: "Missing token" }, 400)

  try {
    const { supabase } = await import("../lib/supabase.js")
    const { data: { user }, error } = await supabase.auth.getUser(access_token)
    if (error || !user) return c.json({ error: "Invalid token" }, 401)
    setSessionCookie(c, access_token)
    return c.json({ ok: true })
  } catch (err) {
    console.error("Token validation error:", err)
    return c.json({ error: "Invalid token" }, 401)
  }
})

// GET /api/auth/me
authRoutes.get("/me", async (c) => {
  const { getCookie } = await import("hono/cookie")
  const { jwtVerify } = await import("jose")
  const token = getCookie(c, "payrequest_session")
  if (!token) return c.json({ error: "Unauthorized" }, 401)

  try {
    if (DOCKER_MODE) {
      const secret = new TextEncoder().encode(process.env.SESSION_SECRET ?? "docker-local-secret")
      const { payload } = await jwtVerify(token, secret)
      const user = payload as SessionUser
      return c.json({ id: user.id, email: user.email, full_name: user.full_name })
    } else {
      const { supabase } = await import("../lib/supabase.js")
      const { data: { user }, error } = await supabase.auth.getUser(token)
      if (error || !user) return c.json({ error: "Unauthorized" }, 401)
      // Look up full_name from users table
      const dbUser = await queryOne<{ full_name: string | null }>(
        "SELECT full_name FROM users WHERE id = $1",
        [user.id]
      )
      return c.json({
        id: user.id,
        email: user.email ?? "",
        full_name: dbUser?.full_name ?? user.user_metadata?.full_name ?? null,
      })
    }
  } catch {
    return c.json({ error: "Unauthorized" }, 401)
  }
})

// POST /api/auth/logout
authRoutes.post("/logout", (c) => {
  clearSessionCookie(c)
  return c.json({ message: "Logged out" })
})

// GET /api/auth/dev-session — DOCKER_MODE only
authRoutes.get("/dev-session", async (c) => {
  if (!DOCKER_MODE) return c.json({ error: "Not found" }, 404)

  const email = c.req.query("email")
  if (!email) return c.json({ error: "email is required" }, 400)

  const user = await queryOne<{ id: string; email: string; full_name: string | null }>(
    "SELECT id, email, full_name FROM users WHERE email = $1",
    [email.toLowerCase().trim()]
  )

  if (!user) return c.json({ error: "User not found" }, 404)

  const secret = new TextEncoder().encode(process.env.SESSION_SECRET ?? "docker-local-secret")
  const token = await new SignJWT({ id: user.id, email: user.email, full_name: user.full_name })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret)

  setSessionCookie(c, token)
  const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:8080"
  return c.redirect(`${frontendUrl}/dashboard`)
})

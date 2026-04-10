import type { Context, Next } from "hono"
import { getCookie } from "hono/cookie"
import { jwtVerify } from "jose"
import type { SessionUser } from "../types/index.js"

type Env = { Variables: { user: SessionUser } }

const COOKIE_NAME = "payrequest_session"
const DOCKER_MODE = process.env.DOCKER_MODE === "true"

export async function requireAuth(c: Context<Env>, next: Next): Promise<Response | void> {
  const token = getCookie(c, COOKIE_NAME)
  if (!token) return c.json({ error: "Unauthorized" }, 401)

  try {
    if (DOCKER_MODE) {
      const secret = new TextEncoder().encode(process.env.SESSION_SECRET ?? "docker-local-secret")
      const { payload } = await jwtVerify(token, secret)
      c.set("user", payload as SessionUser)
    } else {
      const { supabase } = await import("../lib/supabase.js")
      const { data: { user }, error } = await supabase.auth.getUser(token)
      if (error || !user) return c.json({ error: "Unauthorized" }, 401)
      const sessionUser: SessionUser = {
        id: user.id,
        email: user.email ?? "",
        full_name: user.user_metadata?.full_name ?? null,
      }
      c.set("user", sessionUser)
    }
  } catch {
    return c.json({ error: "Unauthorized" }, 401)
  }

  await next()
}

export function setSessionCookie(
  c: Context,
  token: string,
  maxAge = 60 * 60 * 24 * 7 // 7 days
): void {
  const isProduction = process.env.NODE_ENV === "production"
  c.header(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${isProduction ? "; Secure" : ""}`
  )
}

export function clearSessionCookie(c: Context): void {
  c.header(
    "Set-Cookie",
    `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`
  )
}

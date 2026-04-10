import { Hono } from "hono"
import { cors } from "hono/cors"
import { authRoutes } from "./routes/auth.js"
import { requestRoutes } from "./routes/requests.js"
import { publicRoutes } from "./routes/public.js"

const app = new Hono().basePath("/api")

// CORS needed for Docker (same origin in Vercel production)
app.use(
  "*",
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:5173",
    credentials: true,
  })
)

app.get("/health", (c) => c.json({ status: "ok", version: "1.0.0" }))
app.route("/auth", authRoutes)
app.route("/requests", requestRoutes)
app.route("", publicRoutes)

export default app

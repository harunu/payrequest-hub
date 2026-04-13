import { Hono } from "hono"
import { queryOne } from "../lib/db.js"

export const publicRoutes = new Hono()

// GET /api/requests/:token/public — uses shareable_token, not id
publicRoutes.get("/requests/:token/public", async (c) => {
  const { token } = c.req.param()

  const row = await queryOne<{
    amount: string
    note: string | null
    full_name: string | null
    sender_email: string
    expires_at: Date
    status: "PENDING" | "PAID" | "DECLINED" | "CANCELLED"
  }>(
    `SELECT pr.amount, pr.note, pr.expires_at, pr.status,
            u.full_name, u.email as sender_email
     FROM payment_requests pr
     JOIN users u ON u.id = pr.sender_id
     WHERE pr.shareable_token = $1`,
    [token]
  )

  if (!row) return c.json({ error: "Not found" }, 404)

  const is_expired = new Date(row.expires_at) < new Date()
  const display_status =
    row.status === "PENDING" && is_expired ? "EXPIRED" : row.status

  return c.json({
    amount: Number(row.amount).toFixed(2),
    note: row.note,
    sender_name: row.full_name ?? row.sender_email,
    expires_at: new Date(row.expires_at).toISOString(),
    display_status,
  })
})

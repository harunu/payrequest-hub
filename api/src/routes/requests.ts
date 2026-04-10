import { Hono } from "hono"
import { requireAuth } from "../middleware/auth.js"
import { query, queryOne } from "../lib/db.js"
import { validateAmount, formatAmount, parseAmount } from "../lib/decimal.js"
import { isValidContact, contactToFields } from "../lib/validators.js"
import { formatRequest } from "../lib/formatRequest.js"
import type { SessionUser } from "../types/index.js"

type Env = { Variables: { user: SessionUser } }

export const requestRoutes = new Hono<Env>()

function getBaseUrl(c: { req: { url: string } }): string {
  const url = new URL(c.req.url)
  return `${url.protocol}//${url.host}`
}

// POST /api/requests
requestRoutes.post("/", requireAuth, async (c) => {
  const user = c.get("user") as SessionUser
  const body = await c.req.json().catch(() => ({}))
  const { recipient_contact, amount, note } = body as {
    recipient_contact?: string
    amount?: string
    note?: string
  }

  // Validate recipient_contact
  if (!recipient_contact || !isValidContact(recipient_contact)) {
    return c.json({ error: "Enter a valid email or phone number", field: "recipient_contact" }, 422)
  }

  // Check self-request
  const { email: recipEmail } = contactToFields(recipient_contact)
  if (recipEmail && recipEmail.toLowerCase() === user.email.toLowerCase()) {
    return c.json({ error: "You cannot request money from yourself", field: "recipient_contact" }, 422)
  }

  // Validate amount
  if (!amount) return c.json({ error: "Amount is required", field: "amount" }, 422)
  const amountErr = validateAmount(amount)
  if (amountErr) return c.json({ error: amountErr, field: "amount" }, 422)

  // Validate note
  if (note && note.length > 200) {
    return c.json({ error: "Note cannot exceed 200 characters", field: "note" }, 422)
  }

  const { email: recEmail, phone: recPhone } = contactToFields(recipient_contact)
  const normalizedAmount = formatAmount(parseAmount(amount))

  const row = await queryOne<{ id: string; shareable_token: string }>(
    `INSERT INTO payment_requests
     (sender_id, recipient_email, recipient_phone, amount, note)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, shareable_token`,
    [user.id, recEmail, recPhone, normalizedAmount, note ?? null]
  )

  if (!row) return c.json({ error: "Failed to create request" }, 500)

  const baseUrl = getBaseUrl(c)
  return c.json(
    { id: row.id, shareable_url: `${baseUrl}/request/${row.shareable_token}/public` },
    201
  )
})

// GET /api/requests
requestRoutes.get("/", requireAuth, async (c) => {
  const user = c.get("user") as SessionUser
  const role = c.req.query("role") ?? "sent"
  const status = c.req.query("status") ?? "ALL"
  const baseUrl = getBaseUrl(c)

  let sql: string
  let params: unknown[]

  if (role === "sent") {
    sql = `
      SELECT pr.*, u.full_name as sender_name, u.email as sender_email
      FROM payment_requests pr
      JOIN users u ON u.id = pr.sender_id
      WHERE pr.sender_id = $1
      ORDER BY pr.created_at DESC
    `
    params = [user.id]
  } else {
    sql = `
      SELECT pr.*, u.full_name as sender_name, u.email as sender_email
      FROM payment_requests pr
      JOIN users u ON u.id = pr.sender_id
      WHERE pr.recipient_email = (SELECT email FROM users WHERE id = $1)
         OR pr.recipient_phone = (SELECT phone FROM users WHERE id = $1)
      ORDER BY pr.created_at DESC
    `
    params = [user.id]
  }

  const rows = await query<Record<string, unknown>>(sql, params)
  let requests = rows.map(r => formatRequest(r as Parameters<typeof formatRequest>[0], baseUrl))

  if (status && status !== "ALL") {
    requests = requests.filter(r => r.display_status === status)
  }

  return c.json({ requests })
})

// GET /api/requests/:id
requestRoutes.get("/:id", requireAuth, async (c) => {
  const user = c.get("user") as SessionUser
  const { id } = c.req.param()
  const baseUrl = getBaseUrl(c)

  const row = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, u.full_name as sender_name, u.email as sender_email
     FROM payment_requests pr
     JOIN users u ON u.id = pr.sender_id
     WHERE pr.id = $1`,
    [id]
  )

  if (!row) return c.json({ error: "Not found" }, 404)

  // Verify the user is sender or recipient
  const userEmail = user.email.toLowerCase()
  const isSender = row.sender_id === user.id
  const isRecipient =
    (row.recipient_email as string | null)?.toLowerCase() === userEmail

  if (!isSender && !isRecipient) return c.json({ error: "Not found" }, 404)

  return c.json(formatRequest(row as Parameters<typeof formatRequest>[0], baseUrl))
})

// POST /api/requests/:id/pay
requestRoutes.post("/:id/pay", requireAuth, async (c) => {
  const user = c.get("user") as SessionUser
  const { id } = c.req.param()
  const baseUrl = getBaseUrl(c)

  const existing = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, u.email as sender_email
     FROM payment_requests pr
     JOIN users u ON u.id = pr.sender_id
     WHERE pr.id = $1`,
    [id]
  )

  if (!existing) return c.json({ error: "Not found" }, 404)

  const userEmail = user.email.toLowerCase()
  const isSender = existing.sender_id === user.id
  const isRecipient = (existing.recipient_email as string | null)?.toLowerCase() === userEmail

  if (isSender && !isRecipient) return c.json({ error: "Forbidden" }, 403)
  if (!isRecipient) return c.json({ error: "Forbidden" }, 403)

  const row = await queryOne<Record<string, unknown>>(
    `UPDATE payment_requests
     SET status = 'PAID', paid_at = now()
     WHERE id = $1 AND status = 'PENDING' AND expires_at > now()
     RETURNING *`,
    [id]
  )

  if (!row) {
    // Determine specific error
    const current = await queryOne<{ status: string; expires_at: Date }>(
      "SELECT status, expires_at FROM payment_requests WHERE id = $1",
      [id]
    )
    if (!current) return c.json({ error: "Not found" }, 404)
    if (new Date(current.expires_at) < new Date()) {
      return c.json({ error: "This request has expired" }, 409)
    }
    return c.json({ error: `This request has already been ${current.status.toLowerCase()}` }, 409)
  }

  const fullRow = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, u.full_name as sender_name, u.email as sender_email
     FROM payment_requests pr JOIN users u ON u.id = pr.sender_id WHERE pr.id = $1`,
    [id]
  )
  return c.json({ request: formatRequest(fullRow as Parameters<typeof formatRequest>[0], baseUrl) })
})

// POST /api/requests/:id/decline
requestRoutes.post("/:id/decline", requireAuth, async (c) => {
  const user = c.get("user") as SessionUser
  const { id } = c.req.param()
  const baseUrl = getBaseUrl(c)

  const existing = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, u.email as sender_email FROM payment_requests pr
     JOIN users u ON u.id = pr.sender_id WHERE pr.id = $1`,
    [id]
  )
  if (!existing) return c.json({ error: "Not found" }, 404)

  const userEmail = user.email.toLowerCase()
  const isRecipient = (existing.recipient_email as string | null)?.toLowerCase() === userEmail
  const isSender = existing.sender_id === user.id

  if (isSender && !isRecipient) return c.json({ error: "Forbidden" }, 403)
  if (!isRecipient) return c.json({ error: "Forbidden" }, 403)

  const row = await queryOne<Record<string, unknown>>(
    `UPDATE payment_requests SET status = 'DECLINED', declined_at = now()
     WHERE id = $1 AND status = 'PENDING' AND expires_at > now()
     RETURNING *`,
    [id]
  )

  if (!row) {
    const current = await queryOne<{ status: string; expires_at: Date }>(
      "SELECT status, expires_at FROM payment_requests WHERE id = $1", [id]
    )
    if (!current) return c.json({ error: "Not found" }, 404)
    if (new Date(current.expires_at) < new Date()) return c.json({ error: "This request has expired" }, 409)
    return c.json({ error: `This request has already been ${current.status.toLowerCase()}` }, 409)
  }

  const fullRow = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, u.full_name as sender_name, u.email as sender_email
     FROM payment_requests pr JOIN users u ON u.id = pr.sender_id WHERE pr.id = $1`, [id]
  )
  return c.json({ request: formatRequest(fullRow as Parameters<typeof formatRequest>[0], baseUrl) })
})

// POST /api/requests/:id/cancel
requestRoutes.post("/:id/cancel", requireAuth, async (c) => {
  const user = c.get("user") as SessionUser
  const { id } = c.req.param()
  const baseUrl = getBaseUrl(c)

  const existing = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, u.email as sender_email FROM payment_requests pr
     JOIN users u ON u.id = pr.sender_id WHERE pr.id = $1`,
    [id]
  )
  if (!existing) return c.json({ error: "Not found" }, 404)

  if (existing.sender_id !== user.id) return c.json({ error: "Forbidden" }, 403)

  const row = await queryOne<Record<string, unknown>>(
    `UPDATE payment_requests SET status = 'CANCELLED', cancelled_at = now()
     WHERE id = $1 AND sender_id = $2 AND status = 'PENDING'
     RETURNING *`,
    [id, user.id]
  )

  if (!row) {
    const current = await queryOne<{ status: string; expires_at: Date }>(
      "SELECT status, expires_at FROM payment_requests WHERE id = $1", [id]
    )
    if (!current) return c.json({ error: "Not found" }, 404)
    return c.json({ error: `This request has already been ${current.status.toLowerCase()}` }, 409)
  }

  const fullRow = await queryOne<Record<string, unknown>>(
    `SELECT pr.*, u.full_name as sender_name, u.email as sender_email
     FROM payment_requests pr JOIN users u ON u.id = pr.sender_id WHERE pr.id = $1`, [id]
  )
  return c.json({ request: formatRequest(fullRow as Parameters<typeof formatRequest>[0], baseUrl) })
})

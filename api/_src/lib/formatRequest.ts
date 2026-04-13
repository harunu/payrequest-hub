import type { PaymentRequest } from "../types/index.js"

type DbRow = {
  id: string
  sender_id: string
  sender_name: string | null
  sender_email: string
  recipient_email: string | null
  recipient_phone: string | null
  amount: string
  note: string | null
  status: "PENDING" | "PAID" | "DECLINED" | "CANCELLED"
  shareable_token: string
  created_at: Date
  expires_at: Date
  paid_at: Date | null
  declined_at: Date | null
  cancelled_at: Date | null
}

export function formatRequest(row: DbRow, baseUrl: string): PaymentRequest {
  const is_expired = new Date(row.expires_at) < new Date()
  const display_status =
    row.status === "PENDING" && is_expired ? "EXPIRED" : row.status

  return {
    id: row.id,
    sender_id: row.sender_id,
    sender_name: row.sender_name ?? row.sender_email,
    sender_email: row.sender_email,
    recipient_email: row.recipient_email,
    recipient_phone: row.recipient_phone,
    amount: Number(row.amount).toFixed(2),
    note: row.note,
    status: row.status,
    is_expired,
    display_status,
    shareable_url: `${baseUrl}/request/${row.shareable_token}/public`,
    created_at: new Date(row.created_at).toISOString(),
    expires_at: new Date(row.expires_at).toISOString(),
    paid_at: row.paid_at ? new Date(row.paid_at).toISOString() : null,
    declined_at: row.declined_at ? new Date(row.declined_at).toISOString() : null,
    cancelled_at: row.cancelled_at ? new Date(row.cancelled_at).toISOString() : null,
  }
}

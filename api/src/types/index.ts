export type RequestStatus = "PENDING" | "PAID" | "DECLINED" | "CANCELLED" | "EXPIRED"

export type PaymentRequest = {
  id: string
  sender_id: string
  sender_name: string
  sender_email: string
  recipient_email: string | null
  recipient_phone: string | null
  amount: string
  note: string | null
  status: "PENDING" | "PAID" | "DECLINED" | "CANCELLED"
  is_expired: boolean
  display_status: RequestStatus
  shareable_url: string
  created_at: string
  expires_at: string
  paid_at: string | null
  declined_at: string | null
  cancelled_at: string | null
}

export type AuthUser = {
  id: string
  email: string
  full_name: string | null
}

export type CreateRequestPayload = {
  recipient_contact: string
  amount: string
  note?: string
}

export type ApiError = {
  error: string
  field?: string
}

export type PublicRequest = {
  amount: string
  note: string | null
  sender_name: string
  expires_at: string
  display_status: RequestStatus
}

export type SessionUser = {
  id: string
  email: string
  full_name: string | null
}

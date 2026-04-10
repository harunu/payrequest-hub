import type { AuthUser, CreateRequestPayload, PaymentRequest, PublicRequest } from "@/types"

const API = import.meta.env.VITE_API_URL ?? ""

export async function sendMagicLink(email: string): Promise<void> {
  const res = await fetch(`${API}/api/auth/magic-link`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
    credentials: "include",
  })
  if (!res.ok) throw await res.json()
}

export async function getMe(): Promise<AuthUser | null> {
  const res = await fetch(`${API}/api/auth/me`, { credentials: "include" })
  if (res.status === 401) return null
  if (!res.ok) throw await res.json()
  return res.json()
}

export async function logout(): Promise<void> {
  await fetch(`${API}/api/auth/logout`, { method: "POST", credentials: "include" })
}

export async function devSession(email: string): Promise<void> {
  window.location.href = `${API}/api/auth/dev-session?email=${encodeURIComponent(email)}`
}

export async function createRequest(payload: CreateRequestPayload): Promise<{ id: string; shareable_url: string }> {
  const res = await fetch(`${API}/api/requests`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    credentials: "include",
  })
  if (!res.ok) throw await res.json()
  return res.json()
}

export async function getRequests(role: "sent" | "received", status?: string): Promise<PaymentRequest[]> {
  const params = new URLSearchParams({ role, ...(status && status !== "All" ? { status } : {}) })
  const res = await fetch(`${API}/api/requests?${params}`, { credentials: "include" })
  if (!res.ok) throw await res.json()
  const data = await res.json()
  return data.requests
}

export async function getRequest(id: string): Promise<PaymentRequest> {
  const res = await fetch(`${API}/api/requests/${id}`, { credentials: "include" })
  if (!res.ok) throw await res.json()
  return res.json()
}

export async function payRequest(id: string): Promise<PaymentRequest> {
  const res = await fetch(`${API}/api/requests/${id}/pay`, { method: "POST", credentials: "include" })
  if (!res.ok) throw await res.json()
  return (await res.json()).request
}

export async function declineRequest(id: string): Promise<PaymentRequest> {
  const res = await fetch(`${API}/api/requests/${id}/decline`, { method: "POST", credentials: "include" })
  if (!res.ok) throw await res.json()
  return (await res.json()).request
}

export async function cancelRequest(id: string): Promise<PaymentRequest> {
  const res = await fetch(`${API}/api/requests/${id}/cancel`, { method: "POST", credentials: "include" })
  if (!res.ok) throw await res.json()
  return (await res.json()).request
}

export async function getPublicRequest(token: string): Promise<PublicRequest> {
  const res = await fetch(`${API}/api/requests/${token}/public`)
  if (!res.ok) throw await res.json()
  return res.json()
}

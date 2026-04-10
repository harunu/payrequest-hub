import type { AuthUser, CreateRequestPayload, PaymentRequest, PublicRequest } from "@/types"
import { mockUser, mockSentRequests, mockReceivedRequests, allMockRequests } from "./mockData"

const API = import.meta.env.VITE_API_URL ?? ""
const delay = (ms: number) => new Promise(res => setTimeout(res, ms))

// Auth
export async function sendMagicLink(email: string): Promise<void> {
  await delay(1000)
  console.log(`[STUB] Magic link sent to ${email}`)
}

export async function getMe(): Promise<AuthUser | null> {
  await delay(300)
  const stored = localStorage.getItem("payrequest_session")
  if (stored) return JSON.parse(stored) as AuthUser
  return null
}

export async function logout(): Promise<void> {
  await delay(200)
  localStorage.removeItem("payrequest_session")
}

export async function devSession(email: string): Promise<void> {
  await delay(200)
  const user: AuthUser = {
    id: email === "testuser1@example.com" ? "user-1" : "user-2",
    email,
    full_name: email === "testuser1@example.com" ? "Alex Johnson" : "Taylor Smith",
  }
  localStorage.setItem("payrequest_session", JSON.stringify(user))
}

// Requests
export async function createRequest(payload: CreateRequestPayload): Promise<{ id: string; shareable_url: string }> {
  await delay(1000)
  const id = `req-${Date.now()}`
  return { id, shareable_url: `${window.location.origin}/request/${id}/public` }
}

export async function getRequests(role: "sent" | "received", status?: string): Promise<PaymentRequest[]> {
  await delay(400)
  const list = role === "sent" ? mockSentRequests : mockReceivedRequests
  if (status && status !== "All") {
    return list.filter(r => r.display_status === status)
  }
  return list
}

export async function getRequest(id: string): Promise<PaymentRequest> {
  await delay(300)
  const found = allMockRequests.find(r => r.id === id)
  if (found) return found
  return allMockRequests[0]
}

export async function payRequest(id: string): Promise<PaymentRequest> {
  await delay(2500)
  const found = allMockRequests.find(r => r.id === id)
  if (!found) throw new Error("Request not found")
  return { ...found, status: "PAID", display_status: "PAID", paid_at: new Date().toISOString() }
}

export async function declineRequest(id: string): Promise<PaymentRequest> {
  await delay(300)
  const found = allMockRequests.find(r => r.id === id)
  if (!found) throw new Error("Request not found")
  return { ...found, status: "DECLINED", display_status: "DECLINED", declined_at: new Date().toISOString() }
}

export async function cancelRequest(id: string): Promise<PaymentRequest> {
  await delay(300)
  const found = allMockRequests.find(r => r.id === id)
  if (!found) throw new Error("Request not found")
  return { ...found, status: "CANCELLED", display_status: "CANCELLED", cancelled_at: new Date().toISOString() }
}

export async function getPublicRequest(id: string): Promise<PublicRequest> {
  await delay(400)
  const found = allMockRequests.find(r => r.id === id)
  if (found) {
    return {
      amount: found.amount,
      note: found.note,
      sender_name: found.sender_name,
      expires_at: found.expires_at,
      display_status: found.display_status,
    }
  }
  return {
    amount: "50.00",
    note: "Dinner split",
    sender_name: "Alex Johnson",
    expires_at: new Date(Date.now() + 5 * 86400000).toISOString(),
    display_status: "PENDING",
  }
}

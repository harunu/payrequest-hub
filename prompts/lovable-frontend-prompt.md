# P2P Payment Request — Lovable Frontend Prompt

> **Stack:** React + Vite + React Router (Lovable's native stack)
> **Scope:** UI only — pages, components, layouts, forms, states, and styling. All API calls point to `VITE_API_URL` (the backend service). Use mock/stub data during Lovable generation so every state is previewable. The backend agent replaces stubs with real fetch calls during integration.
> **Execution Order:** Run this prompt first. After Lovable finishes generating, immediately go to **Settings → GitHub → Enable Sync** and connect to a new public repo. Note the repo URL — the backend agent clones it.

---

## ⚡ AFTER GENERATION — ENABLE GITHUB SYNC IMMEDIATELY

Once Lovable finishes generating:

1. Go to **Settings → GitHub** in your Lovable project
2. Click **"Connect to GitHub"** and authorize Lovable
3. Create a new **public** repo named `payrequest`
4. Enable **GitHub Sync** — Lovable pushes all commits to `main` automatically
5. Note the repo URL (e.g. `https://github.com/your-username/payrequest`) — the backend agent needs this

**Why it matters:** The backend agent clones this repo and builds on top of it. The commit history (Lovable commits → backend commits → CI/CD → deploy) is part of what the interviewer evaluates.

---

## SYSTEM ROLE

You are a senior product designer and frontend engineer building a **consumer fintech web application** with React, Vite, and React Router. Your output must be production-quality: clean, responsive, accessible, and visually polished — think Venmo or Cash App. Every component must be strongly typed with TypeScript. Use **Tailwind CSS** and **shadcn/ui** exclusively for styling and UI primitives.

---

## WHAT TO BUILD

A **P2P Payment Request** web app where users can request money from friends, manage incoming and outgoing requests, pay or decline requests, and see automatic expiration after 7 days.

The design language must feel:
- **Clean and trustworthy** — users are dealing with money
- **Mobile-first** — most users will be on phones
- **Status-driven** — PENDING / PAID / DECLINED / EXPIRED / CANCELLED must be visually distinct at a glance
- **Action-clear** — every screen has one obvious primary action

---

## ENVIRONMENT & API

All API calls go through a single base URL environment variable:

```typescript
const API_URL = import.meta.env.VITE_API_URL // e.g. http://localhost:4000
```

During Lovable generation, **use mock/stub data** — do not make real network calls. Keep all stub logic in `/src/lib/api.ts` so there is one clean seam to replace.

---

## ROUTING STRUCTURE

Use React Router v6. Define all routes in `/src/main.tsx` or `/src/router.tsx`:

```
/login                   → LoginPage
/dashboard               → DashboardPage       (protected)
/request/new             → NewRequestPage       (protected)
/request/:id             → RequestDetailPage    (protected)
/request/:id/public      → PublicRequestPage    (public)
*                        → NotFoundPage
```

**Protected routes:** If no auth session exists, redirect to `/login?next={current_path}`. Implement a `<ProtectedRoute>` wrapper that reads from the auth context.

---

## AUTH CONTEXT

Create `/src/context/AuthContext.tsx`:

```typescript
type AuthUser = {
  id: string
  email: string
  full_name: string | null
}

type AuthContextType = {
  user: AuthUser | null
  isLoading: boolean
  login: (email: string) => Promise<void>
  logout: () => Promise<void>
}
```

- On app load, call `getMe()` from `/src/lib/api.ts` to restore session
- Wrap entire app in `<AuthProvider>`
- Expose via `useAuth()` hook

**Mock user for Lovable preview:**
```typescript
const mockUser: AuthUser = {
  id: "user-1",
  email: "testuser1@example.com",
  full_name: "Alex Johnson"
}
```

---

## PAGES TO BUILD

### 1. `/login` — Login Page

**Layout:** Centered card on `gray-50` background.

**Elements:**
- App name: `"PayRequest"` with lucide-react `ArrowLeftRight` icon
- Tagline: `"Request money from friends, simply."`
- Subline: `"Enter your email to receive a magic login link"`
- Email input (placeholder: `"you@example.com"`, type: `"email"`)
- Submit button: `"Send Magic Link"` — full width, indigo-600, spinner on loading
- Post-submit: replace button with `"✓ Check your inbox! The link expires in 10 minutes."` in green
- Error: red inline message below input

**Docker Quick Login banner** (shown only when `import.meta.env.VITE_DOCKER_MODE === 'true'`):
```
⚡ Local Dev — Quick Login:
[ Login as testuser1 ]   [ Login as testuser2 ]
```
These buttons call `devSession(email)` from `api.ts` then redirect to `/dashboard`.

**Design:** Card `max-w-sm`, `rounded-xl`, `shadow-md`, `p-8`, white. Centered vertically and horizontally.

---

### 2. `/dashboard` — Dashboard Page

**Layout:** Fixed top navbar, scrollable content below.

**Top Navbar (`<Navbar />`):**
- Left: `"PayRequest"` + icon
- Right: Avatar circle (initials) + name + dropdown (`"Log out"`)
- Mobile: avatar only

**Hero action:** `"+ Request Money"` button — full width mobile, auto desktop, indigo-600, links to `/request/new`.

**Tabs (`<DashboardTabs />`):**
- `"Sent"` and `"Received"` tabs
- Active: indigo underline
- Each tab badge showing PENDING count

**Filter bar (`<FilterBar />`):**
- Status dropdown: `All | Pending | Paid | Declined | Expired | Cancelled`
- Search input: `"Search by name or email…"` — client-side filter

**Sent tab — each `<RequestCard />`:**
- Left: avatar circle (recipient initials) + email/phone
- Center: amount `font-bold text-lg` + note snippet (40 chars max, truncated)
- Right: status badge + relative date (`"2 days ago"`)
- Full row clickable → `/request/:id`
- Hover: `bg-gray-50`

**Received tab — same card + action buttons:**
- `"Pay"` — small, indigo-600
- `"Decline"` — small, outline gray
- Both shown only when `display_status === 'PENDING'`
- `"View"` text link always shown

**Empty state (`<EmptyState />`):** Inline SVG receipt icon + `"No requests yet"` + tab-specific subtext.

**Mock data:**
```typescript
export const mockSentRequests: PaymentRequest[] = [
  { id: "1", sender_id: "user-1", sender_name: "Alex Johnson",
    sender_email: "testuser1@example.com", recipient_email: "alice@example.com",
    recipient_phone: null, amount: "50.00", note: "Dinner split",
    status: "PENDING", is_expired: false, display_status: "PENDING",
    shareable_url: "http://localhost:5173/request/1/public",
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    expires_at: new Date(Date.now() + 5 * 86400000).toISOString(),
    paid_at: null, declined_at: null, cancelled_at: null },
  { id: "2", sender_id: "user-1", sender_name: "Alex Johnson",
    sender_email: "testuser1@example.com", recipient_email: "bob@example.com",
    recipient_phone: null, amount: "120.00", note: "Concert tickets",
    status: "PAID", is_expired: false, display_status: "PAID",
    shareable_url: "http://localhost:5173/request/2/public",
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    expires_at: new Date(Date.now() + 2 * 86400000).toISOString(),
    paid_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    declined_at: null, cancelled_at: null },
  { id: "3", sender_id: "user-1", sender_name: "Alex Johnson",
    sender_email: "testuser1@example.com", recipient_email: "charlie@example.com",
    recipient_phone: null, amount: "200.00", note: "Rent share",
    status: "PENDING", is_expired: true, display_status: "EXPIRED",
    shareable_url: "http://localhost:5173/request/3/public",
    created_at: new Date(Date.now() - 8 * 86400000).toISOString(),
    expires_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    paid_at: null, declined_at: null, cancelled_at: null },
]

export const mockReceivedRequests: PaymentRequest[] = [
  { id: "4", sender_id: "user-2", sender_name: "Dana Martinez",
    sender_email: "dana@example.com", recipient_email: "testuser1@example.com",
    recipient_phone: null, amount: "75.00", note: "Groceries",
    status: "PENDING", is_expired: false, display_status: "PENDING",
    shareable_url: "http://localhost:5173/request/4/public",
    created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    expires_at: new Date(Date.now() + 6 * 86400000).toISOString(),
    paid_at: null, declined_at: null, cancelled_at: null },
  { id: "5", sender_id: "user-3", sender_name: "Evan Kim",
    sender_email: "evan@example.com", recipient_email: "testuser1@example.com",
    recipient_phone: null, amount: "18.00", note: "Coffee run",
    status: "PAID", is_expired: false, display_status: "PAID",
    shareable_url: "http://localhost:5173/request/5/public",
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    expires_at: new Date(Date.now() + 4 * 86400000).toISOString(),
    paid_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    declined_at: null, cancelled_at: null },
]
```

---

### 3. `/request/new` — New Request Page

**Layout:** Centered, `max-w-md`. Back arrow top-left → `/dashboard`. Title: `"New Payment Request"`.

**Field 1 — Recipient**
- Label: `"Send request to"`
- Placeholder: `"Email or phone number (+1 415 555 0101)"`
- Helper: `"We'll notify them when you send the request"`
- Errors: `"Please enter a valid email or phone number"`

**Field 2 — Amount**
- Label: `"Amount"` with `"$"` left adornment inside input
- Input font: `text-2xl font-bold`
- Errors: `"Amount must be greater than $0.00"` / `"Amount cannot exceed $10,000.00"` / `"Use at most 2 decimal places"`

**Field 3 — Note (optional)**
- Textarea 3 rows, placeholder `"What's this for? e.g. Dinner, Rent…"`
- Character counter bottom-right: `"0 / 200"` — red when > 200

**Submit:** `"Send Request"` full-width indigo-600. Loading: spinner + `"Sending…"`.

**Validation:** on blur per field + on submit. Never show errors before user touches a field.

**Mock success (for Lovable preview):** After 1s delay → green inline card:
```
✓ Request sent!
Your request for $50.00 has been sent to alice@example.com
[ View in Dashboard → ]
```

---

### 4. `/request/:id` — Request Detail Page

**Layout:** Centered card `max-w-lg`. Back arrow + breadcrumb: `Dashboard → Request`.

**Amount hero:**
- Amount: `text-6xl font-bold` → `"$50.00"`
- Status badge below
- Note italic gray or `"No note provided"` lighter

**Info grid:**

| Label | Value |
|---|---|
| From | Dana Martinez (dana@example.com) |
| To | you@example.com |
| Requested | Jun 1, 2025 at 3:45 PM |
| Expires | Jun 8, 2025 at 3:45 PM |

**Expiration countdown** (PENDING + not expired): amber clock icon + `"Expires in 5 days, 14 hours"`. Updates every 60s.

**Shareable link** (outgoing only): read-only input + `<CopyButton />` → `"Copied!"` toast.

**Actions — INCOMING PENDING (recipient, not expired):**
- `"Pay $50.00"` — large indigo-600
- `"Decline"` — outline, red text

**Pay flow:**
1. Click → spinner + `"Processing payment…"` for 2500ms
2. → Green checkmark + `"Payment of $50.00 sent to Dana Martinez!"` + `"← Back to Dashboard"`

**Decline flow:** Immediate → red X + `"Request declined"` + `"← Back to Dashboard"`

**Actions — OUTGOING PENDING (sender, not expired):**
- `"Cancel Request"` — outline, red text
- Click → `<ConfirmModal>` title: `"Cancel this request?"`, body: `"This will cancel your $50.00 request to alice@example.com."`, buttons: `"Keep Request"` + `"Yes, Cancel"` (red)
- Confirm → gray X + `"Request cancelled"`

**Terminal states (PAID / DECLINED / CANCELLED / EXPIRED):** Status badge only, no buttons. EXPIRED shows `"This request expired on Jun 8, 2025"`.

**Dev state switcher** (`import.meta.env.DEV` only): small corner dropdown to toggle between all states for preview.

---

### 5. `/request/:id/public` — Public Shareable Page

**Layout:** Minimal, no navbar, `max-w-sm` centered.

- App name small centered at top
- Card: `"[Sender] is requesting money"` + large amount + note + expiration line
- Status badge if terminal
- CTA box:
  - Unauthenticated: `"Log in to pay or decline"` + `"Log in with Email"` → `/login`
  - Authenticated as recipient + PENDING: Pay + Decline buttons
  - Authenticated but not recipient: `"This request was not sent to you"`

---

### 6. `*` — Not Found Page

Centered: `"404 — Page not found"` + `"← Back to Dashboard"`.

---

## SHARED COMPONENTS

### `<RequestStatusBadge status={RequestStatus} />`
```
PENDING   → bg-amber-100  text-amber-800   "● Pending"
PAID      → bg-green-100  text-green-800   "● Paid"
DECLINED  → bg-red-100    text-red-800     "● Declined"
EXPIRED   → bg-gray-100   text-gray-600    "● Expired"
CANCELLED → bg-gray-100   text-gray-600    "● Cancelled"
```
Style: `rounded-full text-xs font-semibold px-2.5 py-0.5`. Always text + color dot — never color alone.

### `<AmountDisplay amount="50.00" size="sm|lg|xl" />`
Uses `formatAmount()` — never `parseFloat`. Sizes: `text-base` / `text-2xl` / `text-5xl`, all `font-bold`.

### `<ExpirationCountdown expiresAt={string} />`
Amber clock icon when active, gray when expired. `useEffect` updates every 60s.

### `<PaymentConfirmation senderName="" amount="" />`
Large green checkmark with scale-in CSS animation + confirmation text.

### `<RequestCard request={PaymentRequest} role="sent|received" onClick={() => void} />`
Full dashboard list item. Handles all states, action buttons for received tab.

### `<EmptyState tab="sent|received" />`
Inline SVG icon + heading + tab-specific subtext.

### `<Navbar user={AuthUser} onLogout={() => void} />`
Fixed top, `h-16`, white, `border-b border-gray-200`, `z-50`.

### `<ConfirmModal title="" body="" onConfirm={() => void} onCancel={() => void} isOpen={boolean} />`
shadcn/ui `<Dialog>`. Focus trap, ESC closes, `aria-labelledby` title.

### `<Toast />`
shadcn/ui `<Sonner>`. Success green 4s, error red 6s, info gray 3s. Mount once in root.

### `<ProtectedRoute />`
Reads `useAuth()`. If `!user && !isLoading` → `<Navigate to="/login?next={pathname}" />`. If `isLoading` → `<PageSpinner />`.

### `<PageSpinner />`
Full-page centered spinner for auth check on mount.

### `<CopyButton text={string} />`
Copy to clipboard. Shows `"Copied!"` tooltip for 2s then resets.

---

## FILE STRUCTURE

```
src/
  main.tsx
  router.tsx
  context/
    AuthContext.tsx
  pages/
    LoginPage.tsx
    DashboardPage.tsx
    NewRequestPage.tsx
    RequestDetailPage.tsx
    PublicRequestPage.tsx
    NotFoundPage.tsx
  components/
    Navbar.tsx
    RequestStatusBadge.tsx
    AmountDisplay.tsx
    ExpirationCountdown.tsx
    PaymentConfirmation.tsx
    RequestCard.tsx
    EmptyState.tsx
    ConfirmModal.tsx
    PageSpinner.tsx
    CopyButton.tsx
    DashboardTabs.tsx
    FilterBar.tsx
    ProtectedRoute.tsx
  lib/
    api.ts          ← ALL fetch calls (stubs now, real calls after backend wiring)
    formatters.ts
    validators.ts
    mockData.ts
  types/
    index.ts
```

---

## TYPESCRIPT TYPES

Define in `/src/types/index.ts`. Backend agent uses these exact same types.

```typescript
export type RequestStatus = "PENDING" | "PAID" | "DECLINED" | "CANCELLED" | "EXPIRED"

export type PaymentRequest = {
  id: string
  sender_id: string
  sender_name: string
  sender_email: string
  recipient_email: string | null
  recipient_phone: string | null
  amount: string              // ALWAYS "125.00" string — never a JS number
  note: string | null
  status: "PENDING" | "PAID" | "DECLINED" | "CANCELLED"  // DB value
  is_expired: boolean
  display_status: RequestStatus
  shareable_url: string
  created_at: string          // ISO 8601
  expires_at: string          // ISO 8601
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
  amount: string              // "50.00" string — never a number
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
```

---

## FORMATTER UTILITIES (`/src/lib/formatters.ts`)

```typescript
// formatAmount("1250.50") → "$1,250.50"
// NEVER use parseFloat or toFixed
export function formatAmount(amount: string): string {
  const [dollars, cents] = amount.split(".")
  const formatted = new Intl.NumberFormat("en-US").format(parseInt(dollars, 10))
  return `$${formatted}.${(cents ?? "00").padEnd(2, "0")}`
}

export function formatDate(iso: string): string        // "Jun 1, 2025 at 3:45 PM"
export function formatRelative(iso: string): string    // "2 days ago"
export function formatCountdown(expiresAt: string): string  // "5 days, 14 hours" | "Expired"
export function getInitials(nameOrEmail: string): string    // "DM" | "DA"
```

---

## VALIDATOR UTILITIES (`/src/lib/validators.ts`)

Returns `null` if valid, error string if invalid.

```typescript
export function validateEmail(value: string): string | null         // RFC 5322 simplified
export function validatePhone(value: string): string | null         // E.164: +[7-15 digits]
export function validateRecipientContact(value: string): string | null  // email OR phone
export function validateAmount(value: string): string | null        // > 0, <= 10000, max 2 decimals
export function validateNote(value: string): string | null          // max 200 chars
```

---

## STUB API FUNCTIONS (`/src/lib/api.ts`)

All fetch calls live here only. Stubs during Lovable; backend agent replaces bodies only — signatures stay identical.

```typescript
const API = import.meta.env.VITE_API_URL ?? ""
const delay = (ms: number) => new Promise(res => setTimeout(res, ms))

// Auth
export async function sendMagicLink(email: string): Promise<void>
export async function getMe(): Promise<AuthUser | null>
export async function logout(): Promise<void>
export async function devSession(email: string): Promise<void>  // Docker only

// Requests
export async function createRequest(payload: CreateRequestPayload): Promise<{ id: string; shareable_url: string }>
export async function getRequests(role: "sent" | "received", status?: string): Promise<PaymentRequest[]>
export async function getRequest(id: string): Promise<PaymentRequest>
export async function payRequest(id: string): Promise<PaymentRequest>
export async function declineRequest(id: string): Promise<PaymentRequest>
export async function cancelRequest(id: string): Promise<PaymentRequest>
export async function getPublicRequest(id: string): Promise<PublicRequest>
```

---

## DESIGN SYSTEM

| Purpose | Tailwind class |
|---|---|
| Primary action | `indigo-600` / hover `indigo-700` |
| Success | `green-600` |
| Warning / Pending | `amber-500` |
| Error / Declined | `red-600` |
| Neutral / Expired | `gray-400` |
| Page background | `gray-50` |
| Card background | `white` |
| Text primary | `gray-900` |
| Text secondary | `gray-500` |

Cards: `rounded-xl shadow-sm` — Buttons: `rounded-lg` — Inputs: `rounded-md` — Badges: `rounded-full`

Tap targets minimum `44×44px`. Form inputs minimum `16px` font (prevents iOS zoom). No horizontal scroll at any viewport.

---

## ACCESSIBILITY

- All inputs: `<label htmlFor>` associated
- No icon-only buttons without `aria-label`
- Status badges: `role="status"` + `aria-label`
- Loading states: `aria-busy="true"` + `aria-live="polite"`
- Modal: `role="dialog"` + `aria-labelledby` + focus trap + ESC closes
- All elements keyboard-navigable (Tab, Enter, Space, Escape)
- Color never sole status indicator — always text + color + icon

---

## SUCCESS CRITERIA

**GitHub Sync (do right after generation)**
- [ ] GitHub Sync enabled, repo is public, URL noted for backend agent

**Pages & Components**
- [ ] All 6 pages render, `npm run build` passes with zero TypeScript errors
- [ ] All pages responsive at 320px, 768px, 1280px
- [ ] All 5 statuses visually distinct
- [ ] Pay: 2500ms spinner → success confirmation
- [ ] Cancel: modal → cancelled state
- [ ] Decline: immediate → declined state
- [ ] Form: field-level errors on blur + submit
- [ ] Note character counter real-time
- [ ] Filter + search work client-side on mock data
- [ ] Empty state renders correctly
- [ ] Toast notifications work
- [ ] Docker Quick Login visible when `VITE_DOCKER_MODE=true`
- [ ] Dev state switcher visible in detail page when `DEV`

**Code Quality**
- [ ] TypeScript strict — no `any`
- [ ] All types in `/src/types/index.ts` only
- [ ] All fetch calls in `/src/lib/api.ts` only
- [ ] `formatAmount` never uses `parseFloat`
- [ ] All mock data in `/src/lib/mockData.ts`
- [ ] Accessibility checks pass

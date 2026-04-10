
# P2P Payment Request — Frontend Build Plan

## Overview
A consumer fintech web app for requesting money from friends, managing payment requests, and tracking statuses. Mobile-first, clean design inspired by Venmo/Cash App. All API calls stubbed for backend integration later.

## Core Architecture

### Types & Utilities (Foundation)
- **`/src/types/index.ts`** — All TypeScript types: `PaymentRequest`, `AuthUser`, `RequestStatus`, `CreateRequestPayload`, `ApiError`, `PublicRequest`
- **`/src/lib/mockData.ts`** — All mock data (sent/received requests with all 5 statuses)
- **`/src/lib/formatters.ts`** — `formatAmount`, `formatDate`, `formatRelative`, `formatCountdown`, `getInitials` (no parseFloat)
- **`/src/lib/validators.ts`** — Email, phone, amount, note validation returning null or error string
- **`/src/lib/api.ts`** — All stub API functions with delays, using mock data. Single seam for backend replacement

### Auth Context
- **`/src/context/AuthContext.tsx`** — `AuthProvider` + `useAuth()` hook with mock user, login/logout/loading state
- **`/src/components/ProtectedRoute.tsx`** — Redirects to `/login?next=` if unauthenticated, shows spinner while loading

### Shared Components
- **`Navbar`** — Fixed top bar with PayRequest branding, user avatar/initials dropdown, logout
- **`RequestStatusBadge`** — Color-coded rounded-full badges for all 5 statuses with dot + text
- **`AmountDisplay`** — Formatted currency display in sm/lg/xl sizes
- **`ExpirationCountdown`** — Amber clock icon with live countdown updating every 60s
- **`RequestCard`** — Dashboard list item with avatar, amount, status, actions for received tab
- **`EmptyState`** — SVG icon + contextual message per tab
- **`ConfirmModal`** — shadcn Dialog with focus trap, accessible labels
- **`PaymentConfirmation`** — Green checkmark with scale-in animation
- **`CopyButton`** — Clipboard copy with "Copied!" tooltip
- **`DashboardTabs`** — Sent/Received tabs with pending count badges
- **`FilterBar`** — Status dropdown + search input for client-side filtering
- **`PageSpinner`** — Full-page centered loading spinner

## Pages (6 total)

### 1. Login Page (`/login`)
- Centered card on gray-50 background with PayRequest branding
- Email input → "Send Magic Link" button with loading spinner
- Post-submit success message in green
- Docker Quick Login banner (conditional on `VITE_DOCKER_MODE`)

### 2. Dashboard (`/dashboard`)
- Navbar + hero "Request Money" CTA button
- Sent/Received tabs with pending count badges
- Filter bar (status dropdown + search)
- Request cards list with all status states
- Action buttons (Pay/Decline) on received pending items
- Empty states per tab

### 3. New Request (`/request/new`)
- Back arrow to dashboard, centered form max-w-md
- Recipient field (email or phone with validation)
- Amount field with $ prefix, large font
- Note textarea with live character counter (0/200)
- Field-level validation on blur + submit
- Mock success card after 1s delay

### 4. Request Detail (`/request/:id`)
- Large amount hero + status badge + note
- Info grid (from, to, requested date, expires date)
- Expiration countdown for pending requests
- Shareable link with copy button (outgoing only)
- Contextual actions: Pay/Decline (incoming), Cancel with confirm modal (outgoing)
- Pay flow: 2500ms spinner → green confirmation
- Decline: immediate state change
- Cancel: modal → cancelled state
- Dev state switcher dropdown (DEV mode only)

### 5. Public Request (`/request/:id/public`)
- Minimal layout, no navbar
- Sender name, amount, note, expiration
- CTA: login prompt if unauthenticated, Pay/Decline if recipient, "not for you" message otherwise

### 6. Not Found (`*`)
- Centered 404 message with link back to dashboard

## Design System
- Primary: indigo-600, Success: green-600, Warning: amber-500, Error: red-600
- Cards: rounded-xl shadow-sm, Buttons: rounded-lg, Inputs: rounded-md, Badges: rounded-full
- Mobile-first responsive at 320px, 768px, 1280px
- 44×44px minimum tap targets, 16px minimum input font

## Accessibility
- All inputs with associated labels, icon buttons with aria-labels
- Status badges with role="status", loading states with aria-busy/aria-live
- Modal with focus trap and ESC close, full keyboard navigation
- Color never sole status indicator

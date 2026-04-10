# PayRequest Hub — Product Specification

## Feature Overview

PayRequest Hub is a P2P payment request web application. Users can send payment requests to others via email or phone number. Recipients can pay, decline, or let requests expire. Senders can cancel pending requests. All requests have a publicly accessible shareable link that shows the request details without requiring login.

## Functional Requirements

### F-01: Magic Link Authentication
**Given** a visitor is on the login page
**When** they enter a valid email and click "Send Magic Link"
**Then** the system sends an OTP email via Supabase and the UI shows a "check your email" confirmation

**Given** a visitor clicks the magic link in their email
**When** they are redirected back to the app
**Then** an HTTP-only session cookie is set and they are redirected to /dashboard

### F-02: Dev Quick Login (Docker mode only)
**Given** the app is running with DOCKER_MODE=true
**When** a visitor clicks "Login as Alex" or "Login as Taylor" on the login page
**Then** the API creates a signed JWT session cookie and redirects to /dashboard without requiring email

### F-03: Session Persistence
**Given** a logged-in user closes and reopens the browser
**When** the app loads and calls GET /api/auth/me
**Then** if the session cookie is valid, the user is returned without needing to log in again

### F-04: Logout
**Given** a logged-in user clicks "Logout"
**When** POST /api/auth/logout is called
**Then** the session cookie is cleared and the user is redirected to the login page

### F-05: Create Payment Request
**Given** a logged-in user fills in the "New Request" form
**When** they submit with a valid recipient contact, amount, and optional note
**Then** a payment request is created, stored in the database, and a shareable link is returned

Validation rules:
- `recipient_contact`: must be a valid email (RFC-5322 simplified) or E.164 phone number
- Cannot be the same as the logged-in user's email
- `amount`: must be a positive number, at most 2 decimal places, max $10,000.00
- `note`: optional, max 200 characters

### F-06: View Sent Requests
**Given** a logged-in user navigates to the dashboard "Sent" tab
**When** the page loads
**Then** all requests where they are the sender are shown, sorted newest first

### F-07: View Received Requests
**Given** a logged-in user navigates to the dashboard "Received" tab
**When** the page loads
**Then** all requests where their email matches the recipient_email are shown

### F-08: Filter Requests by Status
**Given** a user is on the Sent or Received tab
**When** they select a status filter (PENDING, PAID, DECLINED, CANCELLED, EXPIRED)
**Then** only requests matching that display_status are shown

### F-09: Pay a Request
**Given** a recipient is viewing a PENDING, non-expired request
**When** they click "Pay" and confirm
**Then** the request status changes to PAID, paid_at is set to now()

### F-10: Decline a Request
**Given** a recipient is viewing a PENDING, non-expired request
**When** they click "Decline" and confirm
**Then** the request status changes to DECLINED, declined_at is set to now()

### F-11: Cancel a Request
**Given** a sender is viewing one of their PENDING requests
**When** they click "Cancel" and confirm
**Then** the request status changes to CANCELLED, cancelled_at is set to now()

### F-12: Public Request Link
**Given** any person (logged in or not) navigates to /request/{token}/public
**When** the page loads
**Then** the request amount, note, sender name, expiry, and status are shown without requiring login

## Non-Functional Requirements

### Monetary Precision
- All amount arithmetic uses `decimal.js` with ROUND_HALF_UP rounding
- Amounts stored as NUMERIC(12,2) in PostgreSQL — never as float
- API always returns amounts as strings with exactly 2 decimal places (e.g., "50.00")

### Security
- Session tokens stored in HTTP-only, SameSite=Lax cookies — never in localStorage
- In production, Secure flag is added to cookies
- API keys and secrets are never logged or returned in responses
- Telegram token (future) masked in API responses

### Performance
- API endpoints target < 200ms p95 response time
- Database indexes on sender_id, recipient_email, recipient_phone, status, expires_at

### Expiry
- Requests automatically expire 7 days after creation (GENERATED ALWAYS column)
- Expired PENDING requests show display_status = "EXPIRED" without changing the DB status field
- Expired requests cannot be paid or declined

## Data Model

### users
```sql
id          UUID PRIMARY KEY DEFAULT gen_random_uuid()
email       TEXT UNIQUE NOT NULL
phone       TEXT UNIQUE
full_name   TEXT
avatar_url  TEXT
created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
```

### payment_requests
```sql
id               UUID PRIMARY KEY DEFAULT gen_random_uuid()
sender_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
recipient_email  TEXT
recipient_phone  TEXT
amount           NUMERIC(12,2) NOT NULL CHECK (amount > 0 AND amount <= 10000)
note             TEXT CHECK (char_length(note) <= 200)
status           TEXT NOT NULL DEFAULT 'PENDING'
                   CHECK (status IN ('PENDING','PAID','DECLINED','CANCELLED'))
shareable_token  TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::text
created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
expires_at       TIMESTAMPTZ NOT NULL GENERATED ALWAYS AS (created_at + INTERVAL '7 days') STORED
paid_at          TIMESTAMPTZ
declined_at      TIMESTAMPTZ
cancelled_at     TIMESTAMPTZ
CONSTRAINT has_recipient CHECK (recipient_email IS NOT NULL OR recipient_phone IS NOT NULL)
```

## Complete API Contract

All endpoints return JSON. Error responses have shape `{ error: string, field?: string }`.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/health | None | Health check |
| POST | /api/auth/magic-link | None | Send OTP email |
| GET | /api/auth/callback | None | OAuth/magic link callback shim |
| POST | /api/auth/token | None | Exchange Supabase token for session cookie |
| GET | /api/auth/me | Cookie | Get current user |
| POST | /api/auth/logout | None | Clear session cookie |
| GET | /api/auth/dev-session | None (Docker only) | Create dev session by email |
| POST | /api/requests | Cookie | Create payment request |
| GET | /api/requests | Cookie | List sent or received requests |
| GET | /api/requests/:id | Cookie | Get single request |
| POST | /api/requests/:id/pay | Cookie | Mark request as paid |
| POST | /api/requests/:id/decline | Cookie | Decline request |
| POST | /api/requests/:id/cancel | Cookie | Cancel request (sender only) |
| GET | /api/requests/:token/public | None | Public view of request by shareable_token |

## State Transition Diagram

```mermaid
stateDiagram-v2
    [*] --> PENDING : Created
    PENDING --> PAID : Recipient pays
    PENDING --> DECLINED : Recipient declines
    PENDING --> CANCELLED : Sender cancels
    PENDING --> EXPIRED : 7 days pass (computed, no DB write)
    PAID --> [*]
    DECLINED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```

## User Flows

### Create and Share a Request
1. User logs in and clicks "New Request"
2. Fills in recipient email, amount, and optional note
3. Submits form → POST /api/requests → gets back `{ id, shareable_url }`
4. Copies or shares the link: `/request/{token}/public`
5. Request appears in "Sent" tab as PENDING

### Pay a Request via Dashboard
1. Recipient logs in and views "Received" tab
2. Clicks on a PENDING request
3. Clicks "Pay" → confirmation modal
4. POST /api/requests/:id/pay → status becomes PAID
5. Sender sees PAID in "Sent" tab on next load

### Pay via Public Link
1. Recipient opens the shareable URL
2. Sees request details (amount, sender, note)
3. If logged in as the recipient, can click "Pay" which calls the API
4. If not logged in, is prompted to log in first

## Edge Cases and Validation Rules

1. **Self-request**: API returns 422 if recipient_email equals sender's email
2. **Double-pay**: If request is already PAID/DECLINED/CANCELLED, API returns 409 with descriptive message
3. **Expired pay attempt**: API returns 409 with "This request has expired"
4. **Sender pays own request**: API returns 403 Forbidden
5. **Invalid amount**: 0, negative, >10000, >2 decimal places all return 422
6. **Invalid contact**: Neither email nor E.164 phone returns 422
7. **Note too long**: >200 chars returns 422
8. **Missing recipient**: DB constraint enforces at least one of email/phone

## Assumptions

1. Payments are simulated — no real payment gateway integration in v1
2. Phone-based recipient lookup works only if the recipient has registered with that phone number
3. Magic link emails are handled entirely by Supabase; no custom email server needed
4. The "EXPIRED" status is computed at read time; no background job changes DB rows
5. User accounts are created automatically via Supabase trigger on first auth
6. In Docker mode, the two test users are seeded via the migration script
7. Amount currency is USD; no multi-currency support in v1

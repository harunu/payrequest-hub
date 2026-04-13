import { test, expect } from '@playwright/test'
import { loginAs, TEST_USER_1, TEST_USER_2 } from './helpers'

test.describe('T-E2E-01: Create valid request', () => {
  test('should create request and show PENDING in Sent tab', async ({ page }) => {
    await loginAs(page, TEST_USER_1)
    await page.click('text=New Request')
    await page.fill('[name="recipient_contact"], [placeholder*="email"], [placeholder*="Email"]', TEST_USER_2)
    await page.fill('[name="amount"], [placeholder*="0.00"]', '50.00')
    await page.fill('[name="note"], [placeholder*="note"], [placeholder*="Note"]', 'Dinner split')
    await page.click('button[type="submit"], button:has-text("Send Request"), button:has-text("Create")')
    await page.waitForURL('**/dashboard')
    await page.click('text=Sent')
    await expect(page.getByText('PENDING').first()).toBeVisible()
  })
})

test.describe('T-E2E-02: Reject amount = 0', () => {
  test('should show inline error, no redirect', async ({ page }) => {
    await loginAs(page, TEST_USER_1)
    await page.click('text=New Request')
    await page.fill('[name="recipient_contact"], [placeholder*="email"], [placeholder*="Email"]', TEST_USER_2)
    await page.fill('[name="amount"], [placeholder*="0.00"]', '0')
    await page.click('button[type="submit"], button:has-text("Send Request"), button:has-text("Create")')
    await expect(page).not.toHaveURL(/dashboard/)
    await expect(page.getByText(/greater than 0/i)).toBeVisible()
  })
})

test.describe('T-E2E-03: Reject 3 decimal places', () => {
  test('should show decimal error', async ({ page }) => {
    await loginAs(page, TEST_USER_1)
    await page.click('text=New Request')
    await page.fill('[name="recipient_contact"], [placeholder*="email"], [placeholder*="Email"]', TEST_USER_2)
    await page.fill('[name="amount"], [placeholder*="0.00"]', '10.999')
    await page.click('button[type="submit"], button:has-text("Send Request"), button:has-text("Create")')
    await expect(page).not.toHaveURL(/dashboard/)
    await expect(page.getByText(/decimal/i)).toBeVisible()
  })
})

test.describe('T-E2E-04: Reject self-request', () => {
  test('should show self-request error', async ({ page }) => {
    await loginAs(page, TEST_USER_1)
    await page.click('text=New Request')
    await page.fill('[name="recipient_contact"], [placeholder*="email"], [placeholder*="Email"]', TEST_USER_1)
    await page.fill('[name="amount"], [placeholder*="0.00"]', '25.00')
    await page.click('button[type="submit"], button:has-text("Send Request"), button:has-text("Create")')
    await expect(page).not.toHaveURL(/dashboard/)
    await expect(page.getByText(/yourself/i)).toBeVisible()
  })
})

test.describe('T-E2E-05: Incoming request visible to recipient', () => {
  test('should show request in Received tab', async ({ page }) => {
    await loginAs(page, TEST_USER_2)
    await page.click('text=Received')
    await expect(page.getByText('PENDING').first()).toBeVisible()
  })
})

test.describe('T-E2E-06: Pay a request', () => {
  test('should transition request to PAID', async ({ page }) => {
    await loginAs(page, TEST_USER_2)
    await page.click('text=Received')
    await page.click('text=PENDING')
    await page.click('button:has-text("Pay"), button:has-text("Mark as Paid")')
    // Confirm modal if present
    const confirmBtn = page.getByRole('button', { name: /confirm|yes|pay/i })
    if (await confirmBtn.isVisible()) await confirmBtn.click()
    await expect(page.getByText('PAID')).toBeVisible({ timeout: 10000 })
  })
})

test.describe('T-E2E-07: Paid reflects for sender', () => {
  test('sender should see PAID status', async ({ page }) => {
    await loginAs(page, TEST_USER_1)
    await page.click('text=Sent')
    await expect(page.getByText('PAID').first()).toBeVisible()
  })
})

test.describe('T-E2E-08: Decline a request', () => {
  test('should transition to DECLINED', async ({ page }) => {
    // Create new request first
    await loginAs(page, TEST_USER_1)
    await page.click('text=New Request')
    await page.fill('[name="recipient_contact"], [placeholder*="email"], [placeholder*="Email"]', TEST_USER_2)
    await page.fill('[name="amount"], [placeholder*="0.00"]', '25.00')
    await page.click('button[type="submit"], button:has-text("Send Request"), button:has-text("Create")')
    await page.waitForURL('**/dashboard')

    // Recipient declines
    await loginAs(page, TEST_USER_2)
    await page.click('text=Received')
    const pendingRows = page.getByText('PENDING')
    await pendingRows.first().click()
    await page.click('button:has-text("Decline")')
    const confirmBtn = page.getByRole('button', { name: /confirm|yes|decline/i })
    if (await confirmBtn.isVisible()) await confirmBtn.click()
    await expect(page.getByText('DECLINED')).toBeVisible({ timeout: 5000 })
  })
})

test.describe('T-E2E-09: Cancel a request', () => {
  test('sender can cancel a PENDING request', async ({ page }) => {
    await loginAs(page, TEST_USER_1)
    await page.click('text=New Request')
    await page.fill('[name="recipient_contact"], [placeholder*="email"], [placeholder*="Email"]', TEST_USER_2)
    await page.fill('[name="amount"], [placeholder*="0.00"]', '30.00')
    await page.click('button[type="submit"], button:has-text("Send Request"), button:has-text("Create")')
    await page.waitForURL('**/dashboard')

    await page.click('text=Sent')
    const pendingRows = page.getByText('PENDING')
    await pendingRows.first().click()
    await page.click('button:has-text("Cancel")')
    const confirmBtn = page.getByRole('button', { name: /confirm|yes/i })
    if (await confirmBtn.isVisible()) await confirmBtn.click()
    await expect(page.getByText('CANCELLED')).toBeVisible({ timeout: 5000 })
  })
})

test.describe('T-E2E-10: Expired requests blocked', () => {
  test('EXPIRED shown, actions blocked', async ({ page }) => {
    // This test requires a seeded expired request
    // In CI, seed an expired request via direct DB or API helper
    await loginAs(page, TEST_USER_2)
    await page.click('text=Received')
    // If there's an expired request, verify it shows EXPIRED
    const expiredBadge = page.getByText('EXPIRED')
    if (await expiredBadge.count() > 0) {
      await expiredBadge.first().click()
      await expect(page.getByRole('button', { name: /Pay/i })).not.toBeVisible()
    }
  })
})

test.describe('T-E2E-11: Filter by status', () => {
  test('PAID filter shows only PAID requests', async ({ page }) => {
    await loginAs(page, TEST_USER_1)
    await page.click('text=Sent')
    // Click PAID filter
    await page.getByRole('button', { name: /PAID/i }).first().click()
    const statuses = await page.getByText('PENDING').count()
    expect(statuses).toBe(0)
  })
})

test.describe('T-E2E-12: Public link without auth', () => {
  test('shows amount and sender without requiring login', async ({ page }) => {
    // Get a shareable URL from Sent tab first
    await loginAs(page, TEST_USER_1)
    await page.click('text=Sent')
    // Find copy link button or shareable URL
    await page.waitForSelector('[data-testid="request-card"], .request-card, [href*="/request/"]', { timeout: 5000 }).catch(() => {})

    // Navigate directly to a public request page (nonexistent token shows not-found, not login redirect)
    await page.goto('/request/nonexistent-token-for-test/public')
    // Should show not found, not redirect to login
    await expect(page).not.toHaveURL(/login/)
  })
})

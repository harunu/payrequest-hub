import { Page, request as playwrightRequest } from '@playwright/test'

const API_URL = process.env.VITE_API_URL ?? 'http://localhost:4000'
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:8080'

export async function loginAs(page: Page, email: string): Promise<void> {
  // Hit dev-session via the API context (not browser navigation) to get the cookie
  const ctx = await playwrightRequest.newContext()
  const res = await ctx.get(
    `${API_URL}/api/auth/dev-session?email=${encodeURIComponent(email)}`,
    { maxRedirects: 0 }
  )
  // The response sets Set-Cookie — extract it
  const setCookie = res.headers()['set-cookie']
  await ctx.dispose()

  if (setCookie) {
    // Parse the cookie value and inject it into the browser context
    const match = setCookie.match(/payrequest_session=([^;]+)/)
    if (match) {
      await page.context().addCookies([
        {
          name: 'payrequest_session',
          value: match[1],
          domain: new URL(BASE_URL).hostname,
          path: '/',
          httpOnly: true,
          sameSite: 'Lax',
        },
      ])
    }
  }

  // Navigate to dashboard
  await page.goto(`${BASE_URL}/dashboard`)
  await page.waitForURL('**/dashboard')
}

export const TEST_USER_1 = 'testuser1@example.com'
export const TEST_USER_2 = 'testuser2@example.com'

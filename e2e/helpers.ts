import { Page } from '@playwright/test'

const API_URL = process.env.VITE_API_URL ?? 'http://localhost:4000'

export async function loginAs(page: Page, email: string): Promise<void> {
  await page.goto(`${API_URL}/api/auth/dev-session?email=${encodeURIComponent(email)}`)
  await page.waitForURL('**/dashboard')
}

export const TEST_USER_1 = 'testuser1@example.com'
export const TEST_USER_2 = 'testuser2@example.com'

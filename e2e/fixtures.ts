import { test as base, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'

export const TODAY = '2026-12-05'

/** Reset the test database (data/test.db) to the sample data, or to empty tables. */
export function reseed({ empty = false }: { empty?: boolean } = {}) {
  execFileSync('uv', ['run', 'python', '-m', 'accountable.seed', ...(empty ? ['--empty'] : [])], {
    env: { ...process.env, ACCOUNTABLE_DB: 'data/test.db', ACCOUNTABLE_TODAY: TODAY },
    stdio: 'pipe',
  })
}

// Every spec fails on any browser console error or warning, or uncaught page error,
// and the browser's clock says it is TODAY at the real time of day. The server's clock
// follows the same rule (config.now), so entries logged in the browser and changes made
// by the server keep their real order at any hour.
function browserNow(): Date {
  const now = new Date()
  const pinned = new Date(`${TODAY}T00:00:00`)
  pinned.setHours(now.getHours(), now.getMinutes(), now.getSeconds())
  return pinned
}

export const test = base.extend<{ consoleErrors: string[] }>({
  page: async ({ page }, use) => {
    await page.clock.setFixedTime(browserNow())
    await use(page)
  },
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('console', (message) => {
        // Q3: no console errors or warnings in normal use.
        if (message.type() === 'error' || message.type() === 'warning') {
          errors.push(`${message.type()}: ${message.text()}`)
        }
      })
      page.on('pageerror', (error) => errors.push(error.message))
      await use(errors)
      expect(errors, 'browser console errors and warnings').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/** The dialog currently open. */
export const dialog = (page: Page) => page.getByRole('dialog')

/** A table row that contains the given text. */
export const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text })

/** Names in the first column of the table, in order. */
export async function firstColumn(page: Page): Promise<string[]> {
  return page.locator('.data-table tbody tr td:first-child').allInnerTexts()
}

export async function expectToast(page: Page, text: string | RegExp) {
  await expect(page.getByRole('status').filter({ hasText: text }).first()).toBeVisible()
}

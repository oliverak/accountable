import type { Page } from '@playwright/test'
import { expect, expectToast, reseed, test } from './fixtures'

// SC9 and Q1: with the sample data each page and main action finishes well under a second.
// Timed in the browser session after a warm-up visit, so the dev server's first compile is not counted.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed())

const LIMIT_MS = 1000

async function timed(action: () => Promise<unknown>): Promise<number> {
  const start = performance.now()
  await action()
  return performance.now() - start
}

async function warmUp(page: Page) {
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/deals/1']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
  }
}

test('each page opens well under a second', async ({ page }) => {
  await warmUp(page)
  await page.goto('/')
  await expect(page.getByTestId('revenue-won')).toBeVisible()
  const results: Record<string, number> = {}
  for (const [name, ready] of [
    ['Organizations', () => expect(page.locator('.data-table tbody tr')).toHaveCount(15)],
    ['Contacts', () => expect(page.locator('.data-table tbody tr')).toHaveCount(40)],
    ['Deals', () => expect(page.locator('.data-table tbody tr')).toHaveCount(40)],
    ['Pipeline', () => expect(page.locator('.deal-card')).toHaveCount(40)],
    ['Dashboard', () => expect(page.locator('.revenue-tile .recharts-area-curve')).toBeVisible()],
  ] as const) {
    results[name] = await timed(async () => {
      await page.getByRole('link', { name, exact: true }).click()
      await ready()
    })
  }
  console.log(
    'Page times (ms):',
    JSON.stringify(Object.fromEntries(Object.entries(results).map(([k, v]) => [k, Math.round(v)]))),
  )
  for (const [name, ms] of Object.entries(results)) expect(ms, name).toBeLessThan(LIMIT_MS)
})

test('main actions finish well under a second', async ({ page }) => {
  await warmUp(page)
  await page.goto('/deals')
  const search = await timed(async () => {
    await page.getByRole('searchbox').fill('renewal')
    await expect(page.locator('.data-table tbody tr').first()).toContainText(/renewal/i)
  })
  const sort = await timed(async () => {
    await page.getByRole('button', { name: /^Value/ }).click()
    await expect(page.getByRole('columnheader', { name: /Value/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
  })

  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Speedy Co')
  const save = await timed(async () => {
    await page.getByRole('dialog').getByLabel('Name').press('Enter')
    await expectToast(page, 'Speedy Co added')
  })

  await page.goto('/pipeline')
  const name = (await page.locator('[aria-label="New column"] .deal-name').allInnerTexts())[0]
  await page
    .locator('.deal-card')
    .filter({ has: page.getByText(name, { exact: true }) })
    .focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(150)
  const move = await timed(async () => {
    await page.keyboard.press('Space')
    await expect(
      page.getByRole('region', { name: 'Qualified column' }).getByText(name, { exact: true }),
    ).toBeVisible()
    await page.waitForLoadState('networkidle')
  })

  const results = { search, sort, save, move }
  console.log(
    'Action times (ms):',
    JSON.stringify(Object.fromEntries(Object.entries(results).map(([k, v]) => [k, Math.round(v)]))),
  )
  for (const [action, ms] of Object.entries(results)) expect(ms, action).toBeLessThan(LIMIT_MS)
})

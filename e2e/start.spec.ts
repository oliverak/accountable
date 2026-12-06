import { expect, reseed, test } from './fixtures'

// SC1: the app opens on the dashboard with sample data, and every section in the rail loads with data.
test.beforeAll(() => reseed())

test('opens on the dashboard with sample data', async ({ page }) => {
  const data = await (await page.request.get('/api/dashboard')).json()
  const usd = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })
  expect(data.revenue.won_value).toBeGreaterThan(0)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(page.getByTestId('revenue-won')).toHaveText(usd.format(data.revenue.won_value))
  await expect(page.locator('.revenue-tile .recharts-area-curve')).toBeVisible()
})

test('every section in the rail opens with sample data', async ({ page }) => {
  await page.goto('/')
  for (const [name, rows] of [
    ['Organizations', 15],
    ['Contacts', 40],
    ['Deals', 40],
  ] as const) {
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.locator('.data-table tbody tr')).toHaveCount(rows)
  }
  await page.getByRole('link', { name: 'Pipeline' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeVisible()
  await expect(page.locator('.deal-card')).toHaveCount(40)
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByTestId('deals-won')).toHaveText('12')
})

test('the API is reachable through the frontend', async ({ request }) => {
  const response = await request.get('/api/health')
  expect(await response.json()).toEqual({ status: 'ok' })
})

import type { Page } from '@playwright/test'
import { expect, expectToast, reseed, test } from './fixtures'

// SC6, SC7: headline figures match the data, the charts are there, and the dashboard reacts to changes.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed())

const usd = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value)

async function figures(page: Page) {
  return (await page.request.get('/api/dashboard')).json()
}

test('headline figures match the sample data', async ({ page }) => {
  const data = await figures(page)
  expect(data.revenue.won_count).toBe(12)
  expect(data.revenue.lost_count).toBe(6)
  expect(data.open.count).toBe(22)
  expect(data.open.late_count).toBe(4)

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page.getByText('Saturday, December 5')).toBeVisible()
  await expect(page.getByTestId('revenue-won')).toHaveText(usd(data.revenue.won_value))
  await expect(page.getByTestId('deals-won')).toHaveText('12')
  await expect(page.getByTestId('win-rate')).toHaveText('67%')
  await expect(page.getByTestId('open-value')).toHaveText(usd(data.open.value))
  await expect(page.getByText('22 deals')).toBeVisible()
  await expect(page.getByRole('link', { name: '4 late' })).toBeVisible()
  await expect(page.getByTestId('expected-revenue')).toHaveText(
    usd(Math.round(data.open.expected_revenue)),
  )
  await expect(page.getByText('4 overdue · 2 today · 4 upcoming')).toBeVisible()
  await expect(
    page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem'),
  ).toHaveCount(10)
})

test('line chart, bar chart and funnel are drawn', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.revenue-tile .recharts-area-curve')).toBeVisible()
  await expect(
    page.locator('.revenue-tile').getByText('$120K', { exact: true }).first(),
  ).toBeVisible()
  await expect(page.locator('.closed-chart .recharts-bar-rectangle').first()).toBeVisible()
  await expect(page.locator('svg.funnel path')).toHaveCount(5)
  for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won']) {
    await expect(page.locator('.funnel-labels')).toContainText(stage)
  }

  // Hovering the line chart shows the month and value in currency.
  const chart = await page.locator('.revenue-chart').boundingBox()
  if (!chart) throw new Error('chart not drawn')
  await page.mouse.move(chart.x + chart.width * 0.62, chart.y + chart.height / 2)
  await expect(page.locator('.chart-tooltip')).toContainText(/2026/)
  await expect(page.locator('.chart-tooltip')).toContainText(/\$\d/)
})

test('winning a deal raises revenue won and deals won', async ({ page }) => {
  const before = await figures(page)
  const board = await (await page.request.get('/api/pipeline')).json()
  const deal = board.columns[3].deals[0]
  await page.request.post(`/api/deals/${deal.id}/move`, { data: { stage: 'won', index: 0 } })

  await page.goto('/')
  await expect(page.getByTestId('deals-won')).toHaveText('13')
  await expect(page.getByTestId('revenue-won')).toHaveText(
    usd(before.revenue.won_value + deal.value),
  )
  await expect(
    page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem').first(),
  ).toContainText(`${deal.name} · Moved from Negotiation to Won`)
})

test('a new follow-up appears, and Done takes it away', async ({ page }) => {
  await page.goto('/contacts/1')
  await page.getByRole('button', { name: 'Log activity' }).click()
  await page.getByRole('dialog').getByLabel('Type').selectOption('call')
  await page.getByRole('dialog').getByLabel('Description').fill('Call back about the renewal')
  await page
    .getByRole('dialog')
    .getByLabel(/Follow up on/)
    .fill('2026-12-05')
  await page.getByRole('dialog').getByRole('button', { name: 'Log activity' }).click()
  await expectToast(page, 'Activity logged')

  await page.getByRole('link', { name: 'Dashboard' }).click()
  const followUps = page.getByRole('list', { name: 'Open follow-ups' })
  await page.getByRole('button', { name: 'Show all 11' }).click()
  await expect(followUps).toContainText('Call back about the renewal')
  await expect(page.getByText('4 overdue · 3 today · 4 upcoming')).toBeVisible()

  await page.getByRole('button', { name: 'Mark done: Call back about the renewal' }).click()
  await expectToast(page, 'Follow-up marked done')
  await expect(followUps).not.toContainText('Call back about the renewal')
  await expect(page.getByText('4 overdue · 2 today · 4 upcoming')).toBeVisible()
})

test('activity on a deleted record shows "(deleted)"', async ({ page }) => {
  const contact = await (
    await page.request.post('/api/contacts', { data: { name: 'Temporary Tess' } })
  ).json()
  await page.request.post('/api/activities', {
    data: {
      type: 'note',
      description: 'Met at the trade fair',
      occurred_at: '2026-12-05T09:30:00',
      contact_id: contact.id,
    },
  })
  await page.request.delete(`/api/contacts/${contact.id}`)

  await page.goto('/')
  const recent = page.getByRole('list', { name: 'Recent activity' })
  await expect(recent).toContainText('Temporary Tess (deleted)')
  await expect(recent).toContainText('Met at the trade fair')
})

import type { Locator, Page } from '@playwright/test'
import { dialog, expect, expectToast, reseed, row, test } from './fixtures'

// SC4: the pipeline. Most drags use dnd-kit's keyboard sensor (Space, arrows, Space); one uses the mouse.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed())

type Deal = {
  id: number
  name: string
  stage: string
  main_contact_id: number | null
  main_contact_name: string | null
}
type Board = { columns: { stage: string; deals: Deal[] }[] }

const column = (page: Page, label: string) => page.getByRole('region', { name: `${label} column` })
const card = (page: Page, name: string) =>
  page.locator('.deal-card').filter({ has: page.getByText(name, { exact: true }) })
const names = (col: Locator) => col.locator('.deal-card .deal-name').allInnerTexts()
const segment = (page: Page, stage: string) => page.locator(`.strip-segment[data-stage="${stage}"]`)

async function board(page: Page): Promise<Board> {
  return (await page.request.get('/api/pipeline')).json()
}

/** Pick a card up with Space, press the arrow keys, and drop it with Space. */
async function keyboardDrag(page: Page, name: string, keys: string[], drop = 'Space') {
  await card(page, name).focus()
  await page.keyboard.press('Space')
  await expect(page.locator('.drop-placeholder')).toBeVisible()
  for (const key of keys) {
    await page.keyboard.press(key)
    // Let dnd-kit measure the new layout before the next step.
    await page.waitForTimeout(150)
  }
  await page.keyboard.press(drop)
  await expect(page.locator('.drop-placeholder')).toHaveCount(0)
}

test('late cards stand out', async ({ page }) => {
  await page.goto('/pipeline')
  await expect(page.locator('.board .chip-late')).toHaveCount(4)
})

test('dragging to the next column changes stage, probability and totals at once', async ({
  page,
}) => {
  const start = await board(page)
  const deal = start.columns[0].deals[0]
  await page.goto('/pipeline')
  await expect(segment(page, 'new')).toContainText('New · 7')
  await expect(segment(page, 'qualified')).toContainText('Qualified · 6')

  await keyboardDrag(page, deal.name, ['ArrowRight'])
  await expect(column(page, 'Qualified').getByText(deal.name, { exact: true })).toBeVisible()
  await expect(segment(page, 'new')).toContainText('New · 6')
  await expect(segment(page, 'qualified')).toContainText('Qualified · 7')
  await expect(card(page, deal.name).getByRole('img', { name: '25% probability' })).toBeVisible()

  await page.goto('/deals')
  await expect(row(page, deal.name)).toContainText('Qualified')
  await expect(row(page, deal.name)).toContainText('25%')
})

test('reordering within a column keeps the spot after a reload', async ({ page }) => {
  await page.goto('/pipeline')
  const proposal = column(page, 'Proposal')
  const before = await names(proposal)
  await keyboardDrag(page, before[0], ['ArrowDown', 'ArrowDown'])
  const lowered = [before[1], before[2], before[0], ...before.slice(3)]
  await expect.poll(() => names(proposal)).toEqual(lowered)

  const last = lowered[lowered.length - 1]
  await keyboardDrag(page, last, ['ArrowUp'])
  const raised = [...lowered.slice(0, -2), last, lowered[lowered.length - 2]]
  await expect.poll(() => names(proposal)).toEqual(raised)

  await page.reload()
  await expect.poll(() => names(column(page, 'Proposal'))).toEqual(raised)
})

test('Escape cancels a drag and leaves the card where it was', async ({ page }) => {
  await page.goto('/pipeline')
  const before = await names(column(page, 'Negotiation'))
  await keyboardDrag(page, before[0], ['ArrowLeft'], 'Escape')
  await expect.poll(() => names(column(page, 'Negotiation'))).toEqual(before)
})

test('dropping on Won asks for a reason, closes today and makes the contact a customer', async ({
  page,
}) => {
  const deal = (await board(page)).columns[3].deals.find((d) => d.main_contact_id !== null)!
  await page.request.patch(`/api/contacts/${deal.main_contact_id}`, { data: { status: 'lead' } })
  await page.goto('/pipeline')

  await keyboardDrag(page, deal.name, ['ArrowRight'])
  await expect(dialog(page)).toContainText(`${deal.name} won`)
  await expect(dialog(page)).toContainText(`${deal.main_contact_name} is now a customer`)
  await dialog(page)
    .getByLabel(/Reason won/)
    .fill('Fast onboarding plan')
  await dialog(page).getByRole('button', { name: 'Save reason' }).click()
  await expectToast(page, 'Reason saved')
  await expect(column(page, 'Won').getByText(deal.name, { exact: true })).toBeVisible()

  await page.goto(`/deals/${deal.id}`)
  await expect(page.locator('.details')).toContainText('Fast onboarding plan')
  await expect(page.locator('.details')).toContainText('Dec 5, 2026')
  await expect(
    page.getByRole('list', { name: 'Timeline' }).getByText('Moved from Negotiation to Won'),
  ).toHaveCount(1)
  await page.goto(`/contacts/${deal.main_contact_id}`)
  await expect(page.locator('.record-header')).toContainText('Customer')
})

test('dropping on Lost and skipping the reason keeps the move', async ({ page }) => {
  const deal = (await board(page)).columns[3].deals[0]
  await page.goto('/pipeline')
  await keyboardDrag(page, deal.name, ['ArrowRight', 'ArrowRight'])
  await expect(dialog(page)).toContainText(`${deal.name} lost`)
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog(page)).toHaveCount(0)
  await page.reload()
  await expect(column(page, 'Lost').getByText(deal.name, { exact: true })).toBeVisible()
  const saved = await (await page.request.get(`/api/deals/${deal.id}`)).json()
  expect(saved).toMatchObject({ stage: 'lost', probability: 0, closed_reason: null })
})

test('a drop on Lost that fails to save rolls back and asks for no reason', async ({
  page,
  consoleErrors,
}) => {
  const deal = (await board(page)).columns[3].deals[0]
  await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, body: '{}' }))
  await page.goto('/pipeline')
  await keyboardDrag(page, deal.name, ['ArrowRight', 'ArrowRight'])
  await expectToast(page, `Could not move ${deal.name}. It is back where it was.`)
  await expect(column(page, 'Negotiation').getByText(deal.name, { exact: true })).toBeVisible()
  await expect(dialog(page)).toHaveCount(0)
  // The browser logs the deliberate 500; nothing else may appear.
  const unexpected = consoleErrors.filter((e) => !e.includes('500'))
  consoleErrors.length = 0
  expect(unexpected).toEqual([])
})

test('reopening a won deal resets probability and clears the reason', async ({ page }) => {
  const won = (await board(page)).columns[4].deals.find((d) => d.name)!
  await page.goto('/pipeline')
  await keyboardDrag(page, won.name, ['ArrowLeft'])
  await expect(column(page, 'Negotiation').getByText(won.name, { exact: true })).toBeVisible()
  await expect(card(page, won.name).getByRole('img', { name: '75% probability' })).toBeVisible()
  const saved = await (await page.request.get(`/api/deals/${won.id}`)).json()
  expect(saved).toMatchObject({ stage: 'negotiation', probability: 75, closed_reason: null })
})

test('add deal in a column starts at that stage', async ({ page }) => {
  await page.goto('/pipeline')
  await column(page, 'Proposal').getByRole('button', { name: 'Add deal' }).click()
  await expect(dialog(page).getByLabel('Stage')).toHaveValue('proposal')
  await dialog(page).getByLabel('Name').fill('Tidewater security audit')
  await dialog(page).getByLabel('Organization').selectOption({ label: 'Tidewater Systems' })
  await dialog(page).getByLabel(/Value/).fill('45000')
  await dialog(page).getByLabel(/Value/).press('Enter')
  await expectToast(page, 'Tidewater security audit added')
  const proposal = column(page, 'Proposal')
  await expect.poll(async () => (await names(proposal)).at(-1)).toBe('Tidewater security audit')
  await expect(
    card(page, 'Tidewater security audit').getByRole('img', { name: '50% probability' }),
  ).toBeVisible()
})

test('a mouse drag moves a card to another column', async ({ page }) => {
  await page.goto('/pipeline')
  const name = (await names(column(page, 'New')))[0]
  const from = await card(page, name).boundingBox()
  const to = await column(page, 'Proposal').locator('.column-cards').boundingBox()
  if (!from || !to) throw new Error('board not laid out')
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  for (let step = 1; step <= 12; step++) {
    await page.mouse.move(
      from.x + from.width / 2 + ((to.x + to.width / 2 - from.x - from.width / 2) * step) / 12,
      from.y + from.height / 2 + ((to.y + 40 - from.y - from.height / 2) * step) / 12,
    )
  }
  await expect(page.locator('.drop-placeholder')).toBeVisible()
  await expect(column(page, 'Proposal').locator('.drop-placeholder')).toBeVisible()
  await page.mouse.up()
  await expect(column(page, 'Proposal').getByText(name, { exact: true })).toBeVisible()
  await page.reload()
  await expect(column(page, 'Proposal').getByText(name, { exact: true })).toBeVisible()
})

test('a plain click on a card opens the deal', async ({ page }) => {
  await page.goto('/pipeline')
  const name = (await names(column(page, 'Qualified')))[0]
  await card(page, name).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
})

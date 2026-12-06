import type { Locator, Page } from '@playwright/test'
import { dialog, expect, expectToast, reseed, test } from './fixtures'

// M1 to M4 and design decisions 20 to 23: the rail's mode toggle, remembered in the browser.
test.beforeAll(() => reseed())

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'
const WHITE = 'rgb(255, 255, 255)'
const BLACK = 'rgb(0, 0, 0)'
const MIDNIGHT = 'rgb(7, 59, 76)'

const toDark = (page: Page) => page.getByRole('button', { name: 'Switch to dark mode' })
const toLight = (page: Page) => page.getByRole('button', { name: 'Switch to light mode' })
const background = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).backgroundColor)
const rootMode = (page: Page) => page.locator('html').getAttribute('data-mode')

async function expectPageBackground(page: Page, color: string) {
  await expect.poll(() => background(page.locator('body'))).toBe(color)
}

async function openInRail(page: Page, name: string) {
  await page.getByRole('link', { name, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
}

test('opens in light mode when nothing is saved', async ({ page }) => {
  await page.goto('/')
  await expect(toDark(page)).toBeVisible()
  expect(await rootMode(page)).toBeNull()
  await expectPageBackground(page, LIGHT_PAGE)
})

test('the toggle switches every section to dark, and the choice survives a reload', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await expect(page.getByTestId('revenue-won')).toBeVisible()
  // A marker on the window proves the switch happens without a reload.
  await page.evaluate(() => Object.assign(window, { stillTheSamePage: true }))

  await toDark(page).click()
  await expect(toLight(page)).toBeVisible()
  await expectPageBackground(page, DARK_PAGE)
  expect(await page.evaluate(() => 'stillTheSamePage' in window)).toBe(true)
  expect(await background(page.locator('.tile').nth(1))).toBe(BLACK)

  await openInRail(page, 'Organizations')
  expect(await background(page.locator('.table-panel'))).toBe(BLACK)
  await openInRail(page, 'Contacts')
  expect(await background(page.locator('.table-panel'))).toBe(BLACK)
  await openInRail(page, 'Deals')
  expect(await background(page.locator('.table-panel'))).toBe(BLACK)
  await page.getByRole('link', { name: 'Pipeline' }).click()
  await expect(page.locator('.deal-card').first()).toBeVisible()
  expect(await background(page.locator('.deal-card').first())).toBe(BLACK)
  await page.goto('/organizations/1')
  await expect(page.locator('.tile').first()).toBeVisible()
  expect(await background(page.locator('.tile').first())).toBe(BLACK)
  await expectPageBackground(page, DARK_PAGE)

  await page.reload()
  await expect(toLight(page)).toBeVisible()
  await expectPageBackground(page, DARK_PAGE)

  const secondTab = await context.newPage()
  await secondTab.goto('/pipeline')
  await expect(toLight(secondTab)).toBeVisible()
  await expectPageBackground(secondTab, DARK_PAGE)
  await secondTab.close()

  await toLight(page).click()
  await expectPageBackground(page, LIGHT_PAGE)
  await page.reload()
  await expect(toDark(page)).toBeVisible()
  await expectPageBackground(page, LIGHT_PAGE)
})

test('a saved dark mode is applied before the app runs, so the page never flashes light', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('accountable-mode', 'dark'))
  // Serve the app's entry module empty: only index.html's own script can set the mode.
  await page.route('**/src/main.tsx', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: '' }),
  )
  await page.goto('/')
  expect(await rootMode(page)).toBe('dark')
  await expect(page.locator('#root')).toBeEmpty()
})

test('resetting the data with the seed keeps the mode', async ({ page }) => {
  await page.goto('/')
  await toDark(page).click()
  await expectPageBackground(page, DARK_PAGE)
  reseed()
  await page.reload()
  await expect(toLight(page)).toBeVisible()
  await expectPageBackground(page, DARK_PAGE)
})

test('dialogs, toasts, chart tooltips and the revenue tile follow dark mode', async ({ page }) => {
  await page.goto('/')
  await toDark(page).click()

  // Design decision 23: the revenue tile stays Midnight, lighter than the black tiles.
  expect(await background(page.locator('.revenue-tile'))).toBe(MIDNIGHT)
  const chart = page.locator('.revenue-tile .recharts-surface').first()
  const box = await chart.boundingBox()
  if (!box) throw new Error('revenue chart not drawn')
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6)
  await expect(page.locator('.chart-tooltip').first()).toBeVisible()
  expect(await background(page.locator('.chart-tooltip').first())).toBe(MIDNIGHT)

  await openInRail(page, 'Organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await expect(dialog(page)).toBeVisible()
  expect(await background(dialog(page))).toBe(BLACK)
  expect(await background(page.locator('.dialog-overlay'))).toBe('rgba(4, 35, 46, 0.85)')

  await dialog(page).getByLabel('Name').fill('Nightshift Labs')
  await dialog(page).getByLabel('Name').press('Enter')
  await expectToast(page, 'Nightshift Labs added')
  expect(await background(page.locator('.toast').first())).toBe(BLACK)
})

test('the toggle names itself on keyboard focus and switches with Enter', async ({ page }) => {
  await page.goto('/contacts')
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible()
  await page.getByRole('link', { name: 'Pipeline' }).focus()
  await page.keyboard.press('Tab')
  await expect(toDark(page)).toBeFocused()
  await expect(page.getByRole('tooltip')).toHaveText('Switch to dark mode')
  await page.keyboard.press('Enter')
  await expect(toLight(page)).toBeFocused()
  await expectPageBackground(page, DARK_PAGE)
})

test('light mode keeps the colors it had before dark mode was added', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('revenue-won')).toBeVisible()
  await expectPageBackground(page, LIGHT_PAGE)
  expect(await background(page.locator('.tile').nth(1))).toBe(WHITE)
  expect(await background(page.locator('.revenue-tile'))).toBe(MIDNIGHT)
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toHaveCSS(
    'color',
    MIDNIGHT,
  )
  const chart = page.locator('.revenue-tile .recharts-surface').first()
  const box = await chart.boundingBox()
  if (!box) throw new Error('revenue chart not drawn')
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6)
  expect(await background(page.locator('.chart-tooltip').first())).toBe(DARK_PAGE)

  await page.getByRole('link', { name: 'Pipeline' }).click()
  await expect(page.locator('.deal-card').first()).toBeVisible()
  expect(await background(page.locator('.board-column').first())).toBe('rgb(230, 237, 239)')
  expect(await background(page.locator('.deal-card').first())).toBe(WHITE)
})

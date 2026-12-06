import { expect, reseed, test } from './fixtures'

// SC11: with an empty database every table and dashboard tile shows its empty state and a way to start.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed({ empty: true }))
test.afterAll(() => reseed())

for (const [path, title, action] of [
  ['/organizations', 'No organizations yet', 'Add organization'],
  ['/contacts', 'No contacts yet', 'Add contact'],
  ['/deals', 'No deals yet', 'Add deal'],
] as const) {
  test(`${path} shows its empty state`, async ({ page }) => {
    await page.goto(path)
    const empty = page.locator('.table-panel')
    await expect(empty.getByRole('heading', { name: title })).toBeVisible()
    await empty.getByRole('button', { name: action }).click()
    await expect(page.getByRole('dialog', { name: action })).toBeVisible()
  })
}

test('the dashboard shows an empty state in every tile', async ({ page }) => {
  await page.goto('/')
  for (const title of [
    'No deals closed yet',
    'No open deals',
    'Nothing expected yet',
    'No deals yet',
    'No follow-ups due',
    'No activity yet',
  ]) {
    await expect(page.getByRole('heading', { name: title }).first()).toBeVisible()
  }
  await expect(page.locator('.recharts-wrapper')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Add deal' })).toBeVisible()
})

test('the pipeline shows empty columns with Add deal, and the deal form explains what is missing', async ({
  page,
}) => {
  await page.goto('/pipeline')
  await expect(page.locator('.deal-card')).toHaveCount(0)
  await expect(page.getByText('Open pipeline · 0')).toBeVisible()
  await page
    .getByRole('region', { name: 'New column' })
    .getByRole('button', { name: 'Add deal' })
    .click()
  await expect(page.getByRole('dialog')).toContainText('A deal needs an organization.')
})

test('the first record can be added from the empty state', async ({ page }) => {
  await page.goto('/organizations')
  await page.locator('.table-panel').getByRole('button', { name: 'Add organization' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('First Customer Co')
  await page.getByRole('dialog').getByLabel('Name').press('Enter')
  await expect(page.getByRole('link', { name: 'First Customer Co' })).toBeVisible()
})

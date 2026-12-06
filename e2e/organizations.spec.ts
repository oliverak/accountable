import { dialog, expect, expectToast, firstColumn, reseed, row, test } from './fixtures'

// SC2, SC3: add, search, sort, edit, delete with the impact message; reloads keep changes.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed())

const money = (text: string) => Number(text.replace(/[$,]/g, ''))

test('add an organization, find it, edit it, and it survives a reload', async ({ page }) => {
  await page.goto('/organizations')
  await expect(page.getByRole('heading', { name: 'Organizations' })).toBeVisible()
  await page.getByRole('button', { name: 'Add organization' }).click()
  await dialog(page).getByLabel('Name').fill('Zephyr Robotics')
  await dialog(page)
    .getByLabel(/Industry/)
    .fill('Robotics')
  await dialog(page)
    .getByLabel(/Website/)
    .fill('zephyr.example')
  await dialog(page)
    .getByLabel(/Website/)
    .press('Enter')
  await expectToast(page, 'Zephyr Robotics added')
  await expect(row(page, 'Zephyr Robotics')).toContainText('zephyr.example')

  await page.reload()
  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('zeph')
  expect(await firstColumn(page)).toEqual(['Zephyr Robotics'])

  await page.getByRole('button', { name: 'Edit Zephyr Robotics' }).click()
  await expect(dialog(page).getByLabel(/Website/)).toHaveValue('https://zephyr.example')
  await dialog(page).getByLabel('Name').fill('Zephyr Robotics Ltd')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expectToast(page, 'Changes saved')
  await page.reload()
  await page.getByRole('searchbox').fill('zephyr')
  expect(await firstColumn(page)).toEqual(['Zephyr Robotics Ltd'])
})

test('search matches any text column, ignoring case', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('searchbox').fill('LOGISTICS')
  const names = await firstColumn(page)
  expect(names.length).toBeGreaterThan(0)
  for (const name of names) await expect(row(page, name)).toContainText('Logistics')
  await page.getByRole('searchbox').fill('no such company')
  await expect(page.getByText('No matches')).toBeVisible()
})

test('sort by name and by open value', async ({ page }) => {
  await page.goto('/organizations')
  const nameHeader = page.getByRole('button', { name: /^Name/ })
  await nameHeader.click()
  await nameHeader.click()
  const descending = await firstColumn(page)
  expect(descending).toEqual([...descending].sort((a, b) => b.localeCompare(a)))

  await page.getByRole('button', { name: /^Open value/ }).click()
  const values = (await page.locator('.data-table tbody tr td:nth-child(6)').allInnerTexts()).map(
    money,
  )
  expect(values).toEqual([...values].sort((a, b) => a - b))
  await expect(page.getByRole('columnheader', { name: /Open value/ })).toHaveAttribute(
    'aria-sort',
    'ascending',
  )
})

test('the organization page lists its contacts and deals', async ({ page, request }) => {
  const org = await (await request.get('/api/organizations/1')).json()
  await page.goto('/organizations')
  await page.getByRole('link', { name: org.name }).click()
  await expect(page.getByRole('heading', { level: 1, name: org.name })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Contacts' }).getByRole('listitem')).toHaveCount(
    org.contacts.length,
  )
  await expect(page.getByRole('list', { name: 'Deals' }).getByRole('listitem')).toHaveCount(
    org.deals.length,
  )

  await page.getByRole('button', { name: 'Add contact' }).click()
  await expect(dialog(page).getByLabel(/Organization/)).toHaveValue(String(org.id))
  await page.keyboard.press('Escape')
})

test('deleting an organization explains the impact and unlinks, not deletes', async ({
  page,
  request,
}) => {
  const org = await (await request.get('/api/organizations/1')).json()
  const impact = await (await request.get('/api/organizations/1/delete-impact')).json()
  await page.goto('/organizations')
  await page.getByRole('button', { name: `Delete ${org.name}` }).click()
  const confirm = page.getByRole('alertdialog', { name: `Delete ${org.name}?` })
  await expect(confirm).toContainText(
    `${impact.contacts} contacts and ${impact.deals} deals will no longer be linked to an organization. ${impact.activities} activities will be kept.`,
  )
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expectToast(page, `${org.name} deleted`)
  await page.reload()
  await expect(page.getByRole('link', { name: org.name })).toHaveCount(0)

  await page.goto('/deals')
  for (const deal of org.deals) {
    await expect(row(page, deal.name)).toContainText('No organization')
  }
  await page.goto('/contacts')
  for (const contact of org.contacts) {
    await expect(row(page, contact.name)).toBeVisible()
  }
})

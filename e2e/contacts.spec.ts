import { dialog, expect, expectToast, firstColumn, reseed, row, test } from './fixtures'

// SC2, SC3: add a lead, a qualified contact and a customer; status filter; edit; delete keeps deals.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed())

test('add contacts at each status and filter by status', async ({ page }) => {
  await page.goto('/contacts')
  for (const [name, status] of [
    ['Lena Leadwell', 'Lead'],
    ['Quinn Qualley', 'Qualified'],
    ['Cara Custer', 'Customer'],
  ]) {
    await page.getByRole('button', { name: 'Add contact' }).click()
    await dialog(page).getByLabel('Name').fill(name)
    await dialog(page)
      .getByLabel(/Email/)
      .fill(`${name.split(' ')[0].toLowerCase()}@zephyr.example`)
    await dialog(page).getByLabel('Status').selectOption({ label: status })
    await dialog(page)
      .getByLabel(/Organization/)
      .selectOption({ label: 'Quillstone Software' })
    await dialog(page).getByRole('button', { name: 'Add contact' }).click()
    await expectToast(page, `${name} added`)
    await expect(row(page, name)).toContainText(status)
  }

  await page.getByLabel('Status').selectOption('customer')
  const customers = await firstColumn(page)
  expect(customers).toContain('Cara Custer')
  expect(customers).not.toContain('Lena Leadwell')
  for (const badge of await page.locator('.data-table tbody tr td:nth-child(2)').allInnerTexts()) {
    expect(badge).toBe('Customer')
  }
  await page.getByLabel('Status').selectOption('lead')
  expect(await firstColumn(page)).toContain('Lena Leadwell')
  await page.getByLabel('Status').selectOption('all')
  await page.getByRole('searchbox').fill('zephyr.example')
  expect((await firstColumn(page)).sort()).toEqual([
    'Cara Custer',
    'Lena Leadwell',
    'Quinn Qualley',
  ])
})

test('edit a contact and it survives a reload', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Edit Lena Leadwell' }).click()
  await dialog(page)
    .getByLabel(/Job title/)
    .fill('Head of Operations')
  await dialog(page).getByLabel('Status').selectOption('qualified')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expectToast(page, 'Changes saved')
  await page.reload()
  await expect(row(page, 'Lena Leadwell')).toContainText('Head of Operations')
  await expect(row(page, 'Lena Leadwell')).toContainText('Qualified')
})

test('the contact page shows organization, deals and timeline', async ({ page, request }) => {
  const deals = await (await request.get('/api/deals')).json()
  const deal = deals.find((d: { main_contact_id: number | null }) => d.main_contact_id !== null)
  const contact = await (await request.get(`/api/contacts/${deal.main_contact_id}`)).json()
  await page.goto('/contacts')
  await page.getByRole('link', { name: contact.name, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: contact.name })).toBeVisible()
  await expect(page.getByRole('link', { name: contact.organization.name })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Deals' })).toContainText(deal.name)
  await expect(page.getByRole('list', { name: 'Timeline' }).getByRole('listitem')).toHaveCount(
    contact.timeline.length,
  )
})

test('deleting a contact keeps their deals', async ({ page, request }) => {
  const deals = await (await request.get('/api/deals')).json()
  const deal = deals.find((d: { main_contact_id: number | null }) => d.main_contact_id !== null)
  const contact = await (await request.get(`/api/contacts/${deal.main_contact_id}`)).json()
  await page.goto('/contacts')
  await page.getByRole('button', { name: `Delete ${contact.name}` }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText(/will no longer have a main contact/)
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expectToast(page, `${contact.name} deleted`)
  await expect(page.getByRole('link', { name: contact.name, exact: true })).toHaveCount(0)

  await page.goto('/deals')
  await expect(row(page, deal.name)).toBeVisible()
  await expect(row(page, deal.name)).not.toContainText(contact.name)
})

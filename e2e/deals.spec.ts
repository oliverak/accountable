import { dialog, expect, expectToast, firstColumn, reseed, row, test } from './fixtures'

// SC2, SC3, SC4: add, search, sort, edit, delete; late badge; closing in the edit form asks for a reason.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed())

const money = (text: string) => Number(text.replace(/[$,]/g, ''))

test('add a deal: stage probability and expected revenue fill in', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await dialog(page).getByLabel('Name').fill('Quillstone data migration')
  await dialog(page).getByLabel('Organization').selectOption({ label: 'Quillstone Software' })
  await dialog(page).getByLabel('Stage').selectOption('qualified')
  await dialog(page).getByLabel(/Value/).fill('12500')
  await dialog(page)
    .getByLabel(/Close date/)
    .fill('2027-02-15')
  await dialog(page).getByLabel(/Value/).press('Enter')
  await expectToast(page, 'Quillstone data migration added')
  const added = row(page, 'Quillstone data migration')
  await expect(added).toContainText('Qualified')
  await expect(added).toContainText('$12,500')
  await expect(added).toContainText('25%')
  await expect(added).toContainText('$3,125')
  await expect(added).toContainText('Feb 15, 2027')
  await page.reload()
  await expect(row(page, 'Quillstone data migration')).toBeVisible()
})

test('search and sort deals', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('searchbox').fill('negotiation')
  const names = await firstColumn(page)
  expect(names.length).toBeGreaterThan(0)
  for (const name of names) await expect(row(page, name)).toContainText('Negotiation')

  await page.getByRole('searchbox').fill('')
  await page.getByRole('button', { name: /^Value/ }).click()
  const values = (await page.locator('.data-table tbody tr td:nth-child(5)').allInnerTexts()).map(
    money,
  )
  expect(values).toEqual([...values].sort((a, b) => a - b))
  await page.getByRole('button', { name: /^Value/ }).click()
  const descending = (
    await page.locator('.data-table tbody tr td:nth-child(5)').allInnerTexts()
  ).map(money)
  expect(descending).toEqual([...descending].sort((a, b) => b - a))
})

test('late deals carry a Late badge', async ({ page, request }) => {
  const deals = await (await request.get('/api/deals')).json()
  const late = deals.filter((d: { is_late: boolean }) => d.is_late)
  expect(late.length).toBe(4)
  await page.goto('/deals')
  await expect(page.locator('.data-table .chip-late')).toHaveCount(4)
  for (const deal of late) await expect(row(page, deal.name)).toContainText('Late')
})

test('closing a deal in the edit form asks for a reason and applies the rules', async ({
  page,
  request,
}) => {
  const deals = await (await request.get('/api/deals')).json()
  const deal = deals.find(
    (d: { stage: string; main_contact_id: number | null }) =>
      d.stage === 'negotiation' && d.main_contact_id !== null,
  )
  await request.patch(`/api/contacts/${deal.main_contact_id}`, { data: { status: 'lead' } })

  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(dialog(page).getByLabel(/Reason/)).toHaveCount(0)
  await dialog(page).getByLabel('Stage').selectOption('won')
  // C1: a closed deal's probability is fixed by its stage.
  await expect(dialog(page).getByLabel(/Probability/)).toHaveValue('100')
  await expect(dialog(page).getByLabel(/Probability/)).toBeDisabled()
  await dialog(page)
    .getByLabel(/Reason won/)
    .fill('Strong references')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expectToast(page, 'Changes saved')

  await expect(page.locator('.record-header')).toContainText('Won')
  await expect(page.locator('.details')).toContainText('Strong references')
  await expect(page.locator('.details')).toContainText('Dec 5, 2026')
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText(
    'Moved from Negotiation to Won',
  )

  await page.getByRole('link', { name: deal.main_contact_name }).click()
  await expect(page.locator('.record-header')).toContainText('Customer')
})

test('delete a deal', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Delete Quillstone data migration' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expectToast(page, 'Quillstone data migration deleted')
  await page.reload()
  await expect(row(page, 'Quillstone data migration')).toHaveCount(0)
})

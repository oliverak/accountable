import { dialog, expect, reseed, test } from './fixtures'

// SC8: missing required fields and bad formats show errors under the field; nothing crashes.
test.beforeAll(() => reseed())

test('organization: name required and website format', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await dialog(page)
    .getByLabel(/Website/)
    .fill('not a site')
  await dialog(page)
    .getByLabel(/Website/)
    .press('Enter')
  await expect(dialog(page).getByText('Enter a name')).toBeVisible()
  await expect(dialog(page).getByText('Enter a valid website, such as acme.com')).toBeVisible()
  await expect(dialog(page).getByLabel('Name')).toBeFocused()

  await dialog(page).getByLabel('Name').fill('Valid Name')
  await dialog(page)
    .getByLabel(/Website/)
    .fill('valid.example')
  await expect(dialog(page).getByText('Enter a name')).toHaveCount(0)
  await expect(dialog(page).getByText(/Enter a valid website/)).toHaveCount(0)
})

test('contact: email checked when leaving the field', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await dialog(page).getByLabel(/Email/).fill('ann@')
  await dialog(page).getByLabel(/Email/).press('Tab')
  await expect(dialog(page).getByText('Enter a valid email address')).toBeVisible()
  await expect(dialog(page).getByLabel(/Email/)).toHaveAttribute('aria-invalid', 'true')
})

test('deal: organization, value and probability rules', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await dialog(page)
    .getByLabel(/Probability/)
    .fill('150')
  await dialog(page).getByRole('button', { name: 'Add deal' }).click()
  await expect(dialog(page).getByText('Enter a name')).toBeVisible()
  await expect(
    dialog(page).locator('.field-error', { hasText: 'Choose an organization' }),
  ).toBeVisible()
  await expect(dialog(page).getByText('Enter a value')).toBeVisible()
  await expect(dialog(page).getByText('Enter a whole number from 0 to 100')).toBeVisible()

  await dialog(page).getByLabel(/Value/).fill('12.345')
  await dialog(page).getByLabel(/Value/).press('Tab')
  await expect(
    dialog(page).getByText('Enter an amount of 0 or more, with at most 2 decimals'),
  ).toBeVisible()
})

test('activity: description required', async ({ page }) => {
  await page.goto('/contacts/1')
  await page.getByRole('button', { name: 'Log activity' }).click()
  await dialog(page).getByRole('button', { name: 'Log activity' }).click()
  await expect(dialog(page).getByText('Enter a description')).toBeVisible()
})

test('a missing record shows a message, not a blank page', async ({ page }) => {
  page.on('console', () => {})
  await page.goto('/organizations')
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await page.goto('/no-such-page')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})

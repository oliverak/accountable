import type { Page } from '@playwright/test'
import { expect, expectToast, reseed, test } from './fixtures'

// SC10 and Q2: Tab, Enter and Esc in every form and dialog; focus starts on the first field and returns to the trigger.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed())

const dialog = (page: Page) => page.getByRole('dialog')

async function openWithKeyboard(page: Page, name: string) {
  const trigger = page.getByRole('button', { name, exact: true }).first()
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog(page)).toBeVisible()
  return trigger
}

test('the rail is reachable by Tab and names each section on focus', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Dashboard' })).toBeFocused()
  await expect(page.getByRole('tooltip', { name: 'Dashboard' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Organizations' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Organizations' })).toBeVisible()
})

test('organization form: Tab through fields, Enter saves, Esc cancels', async ({ page }) => {
  await page.goto('/organizations')
  const trigger = await openWithKeyboard(page, 'Add organization')
  await expect(dialog(page).getByLabel('Name')).toBeFocused()
  await page.keyboard.type('Keyboard Labs')
  await page.keyboard.press('Tab')
  await expect(dialog(page).getByLabel(/Industry/)).toBeFocused()
  await page.keyboard.type('Software')
  await page.keyboard.press('Tab')
  await expect(dialog(page).getByLabel(/Website/)).toBeFocused()
  await page.keyboard.type('keyboardlabs.example')
  await page.keyboard.press('Enter')
  await expectToast(page, 'Keyboard Labs added')
  await expect(dialog(page)).toHaveCount(0)
  await expect(trigger).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(dialog(page)).toBeVisible()
  await page.keyboard.type('Never saved')
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(page.getByRole('link', { name: 'Never saved' })).toHaveCount(0)
})

test('contact and deal forms open, save and cancel by keyboard', async ({ page }) => {
  await page.goto('/contacts')
  let trigger = await openWithKeyboard(page, 'Add contact')
  await expect(dialog(page).getByLabel('Name')).toBeFocused()
  await page.keyboard.type('Kay Board')
  await page.keyboard.press('Enter')
  await expectToast(page, 'Kay Board added')
  await expect(trigger).toBeFocused()

  await page.goto('/deals')
  trigger = await openWithKeyboard(page, 'Add deal')
  await expect(dialog(page).getByLabel('Name')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('row actions and the delete dialog work by keyboard', async ({ page }) => {
  await page.goto('/organizations')
  const remove = page.getByRole('button', { name: 'Delete Keyboard Labs' })
  await remove.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(remove).toBeFocused()

  const edit = page.getByRole('button', { name: 'Edit Keyboard Labs' })
  await edit.focus()
  await page.keyboard.press('Enter')
  await expect(dialog(page).getByLabel('Name')).toBeFocused()
  await expect(dialog(page).getByLabel('Name')).toHaveValue('Keyboard Labs')
  await page.keyboard.press('Escape')
  await expect(edit).toBeFocused()
})

test('activity dialog: log by keyboard with Ctrl+Enter from the description', async ({ page }) => {
  await page.goto('/contacts/2')
  const trigger = await openWithKeyboard(page, 'Log activity')
  await expect(dialog(page).getByLabel('Type')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog(page).getByLabel('Description')).toBeFocused()
  await page.keyboard.type('Logged without a mouse')
  await page.keyboard.press('Control+Enter')
  await expectToast(page, 'Activity logged')
  await expect(trigger).toBeFocused()
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText('Logged without a mouse')
})

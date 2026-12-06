import { dialog, expect, expectToast, reseed, test } from './fixtures'
import type { Page } from '@playwright/test'

// SC5: log activities with follow-ups on contacts and deals; newest first; stage changes appear by themselves.
test.describe.configure({ mode: 'serial' })
test.beforeAll(() => reseed())

const timeline = (page: Page) => page.getByRole('list', { name: 'Timeline' })

async function log(page: Page, type: string, description: string, followUp?: string) {
  await page.getByRole('button', { name: 'Log activity' }).click()
  await dialog(page).getByLabel('Type').selectOption(type)
  await dialog(page).getByLabel('Description').fill(description)
  if (followUp)
    await dialog(page)
      .getByLabel(/Follow up on/)
      .fill(followUp)
  await dialog(page).getByRole('button', { name: 'Log activity' }).click()
  await expectToast(page, 'Activity logged')
}

test('log a note, call and email on a contact, newest first', async ({ page }) => {
  await page.goto('/contacts/40')
  await log(page, 'call', 'Intro call about the rollout')
  await log(page, 'note', 'Prefers short meetings')
  await log(page, 'email', 'Sent the pricing sheet', '2026-12-09')

  const entries = timeline(page).getByRole('listitem')
  await expect(entries.nth(0)).toContainText('Sent the pricing sheet')
  await expect(entries.nth(0)).toContainText('Follow up Dec 9, 2026')
  await expect(entries.nth(1)).toContainText('Prefers short meetings')
  await expect(entries.nth(2)).toContainText('Intro call about the rollout')
  await page.reload()
  await expect(entries.nth(0)).toContainText('Sent the pricing sheet')
})

test('activities on a deal, and stage changes appear by themselves', async ({ page, request }) => {
  const deals = await (await request.get('/api/deals')).json()
  const deal = deals.find(
    (d: { stage: string; organization_id: number | null }) => d.stage === 'proposal',
  )
  await page.goto(`/deals/${deal.id}`)
  await log(page, 'note', 'Asked for a revised quote', '2026-12-03')
  await expect(timeline(page).getByRole('listitem').first()).toContainText('2d overdue')

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await dialog(page).getByLabel('Stage').selectOption('negotiation')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expect(timeline(page).getByRole('listitem').first()).toContainText(
    'Moved from Proposal to Negotiation',
  )
  await expect(page.getByRole('button', { name: /Edit activity: Moved from/ })).toHaveCount(0)

  // The deal's activities also show on its main contact's timeline.
  if (deal.main_contact_id !== null) {
    await page.goto(`/contacts/${deal.main_contact_id}`)
    await expect(timeline(page)).toContainText('Asked for a revised quote')
    await expect(timeline(page)).toContainText(deal.name)
  }
})

test('edit and delete an activity', async ({ page }) => {
  await page.goto('/contacts/40')
  await page.getByRole('button', { name: 'Edit activity: Prefers short meetings' }).click()
  await dialog(page).getByLabel('Description').fill('Prefers short morning meetings')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expectToast(page, 'Activity saved')
  await expect(timeline(page)).toContainText('Prefers short morning meetings')

  await page.getByRole('button', { name: 'Delete activity: Intro call about the rollout' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expectToast(page, 'Activity deleted')
  await expect(timeline(page)).not.toContainText('Intro call about the rollout')
})

test('marking a follow-up done takes it off the open follow-ups', async ({ page, request }) => {
  const isOpen = async () =>
    (
      (await (await request.get('/api/dashboard')).json()).follow_ups as { description: string }[]
    ).some((f) => f.description === 'Sent the pricing sheet')
  expect(await isOpen()).toBe(true)
  await page.goto('/contacts/40')
  await page.getByRole('button', { name: 'Mark follow-up done: Sent the pricing sheet' }).click()
  await expectToast(page, 'Follow-up marked done')
  await expect(timeline(page)).toContainText('(done)')
  expect(await isOpen()).toBe(false)
})

import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { sampleData } from '../../test/fakeApi'
import { confirmDelete, dialog, openPage } from '../../test/pages'

afterEach(() => {
  vi.unstubAllGlobals()
})

const table = () => screen.getByRole('table')

describe('Contacts page', () => {
  it('lists contacts with their status and organization', async () => {
    openPage('/contacts')
    const row = (await screen.findByRole('link', { name: 'Ann Lee' })).closest('tr')!
    expect(within(row).getByText('Customer')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Acme' })).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'ann@acme.com' })).toBeInTheDocument()
    expect(screen.getByText('3 contacts')).toBeInTheDocument()
  })

  it('filters by status', async () => {
    const { user } = openPage('/contacts')
    await screen.findByRole('link', { name: 'Ann Lee' })
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'qualified')
    expect(within(table()).getByRole('link', { name: 'Bo Chen' })).toBeInTheDocument()
    expect(within(table()).queryByRole('link', { name: 'Ann Lee' })).not.toBeInTheDocument()
  })

  it('says when no contact has the chosen status', async () => {
    const data = sampleData()
    const { user } = openPage('/contacts', { ...data, contacts: data.contacts.slice(2) })
    await screen.findByRole('link', { name: 'Cy Diaz' })
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'customer')
    expect(screen.getByText('No customer contacts')).toBeInTheDocument()
  })

  it('offers to add the first contact when there are none', async () => {
    openPage('/contacts', { ...sampleData(), contacts: [] })
    expect(await screen.findByText('No contacts yet')).toBeInTheDocument()
  })

  it('adds a contact at an organization', async () => {
    const { user, api } = openPage('/contacts')
    await user.click(await screen.findByRole('button', { name: 'Add contact' }))
    await user.type(within(dialog()).getByLabelText('Name'), 'Dee Fox')
    await user.selectOptions(within(dialog()).getByLabelText('Status'), 'qualified')
    await user.selectOptions(within(dialog()).getByLabelText(/Organization/), 'Northwind')
    await user.click(within(dialog()).getByRole('button', { name: 'Add contact' }))
    expect(await screen.findByRole('link', { name: 'Dee Fox' })).toBeInTheDocument()
    expect(api.tables.contacts.at(-1)).toMatchObject({ status: 'qualified', organization_id: 2 })
  })

  it('edits and deletes a contact from its row', async () => {
    const { user } = openPage('/contacts')
    await user.click(await screen.findByRole('button', { name: 'Edit Cy Diaz' }))
    expect(within(dialog()).getByLabelText(/Phone/)).toHaveValue('+1 555 100 2000')
    await user.type(within(dialog()).getByLabelText(/Job title/), 'Owner')
    await user.click(within(dialog()).getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Owner')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete Cy Diaz' }))
    await confirmDelete(user)
    await waitFor(() =>
      expect(within(table()).queryByRole('link', { name: 'Cy Diaz' })).not.toBeInTheDocument(),
    )
  })
})

describe('Contact page', () => {
  it('shows details, deals and a timeline that names the deal of each entry', async () => {
    openPage('/contacts/1')
    expect(await screen.findByRole('heading', { name: 'Ann Lee' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Acme' })).toHaveAttribute('href', '/organizations/1')
    expect(screen.getByText('Buyer')).toBeInTheDocument()
    const deals = screen.getByRole('list', { name: 'Deals' })
    expect(within(deals).getByRole('link', { name: 'Acme renewal' })).toBeInTheDocument()
    const timeline = screen.getByRole('list', { name: 'Timeline' })
    expect(within(timeline).getByText('Intro call')).toBeInTheDocument()
    expect(within(timeline).getByRole('link', { name: 'Acme renewal' })).toBeInTheDocument()
    expect(within(timeline).getByText(/^Follow up/)).toBeInTheDocument()
  })

  it('shows a contact with no organization, deals or activity', async () => {
    openPage('/contacts/3', { ...sampleData(), activities: [] })
    expect(await screen.findByRole('heading', { name: 'Cy Diaz' })).toBeInTheDocument()
    expect(screen.getByText('No organization')).toBeInTheDocument()
    expect(screen.getByText('No deals yet')).toBeInTheDocument()
    expect(screen.getByText('Nothing logged yet')).toBeInTheDocument()
    // A deal needs an organization, so there is nothing to add it to.
    expect(screen.queryByRole('button', { name: 'Add deal' })).not.toBeInTheDocument()
  })

  it('logs an activity with a follow-up', async () => {
    const { user, api } = openPage('/contacts/1')
    await user.click(await screen.findByRole('button', { name: 'Log activity' }))
    await user.selectOptions(within(dialog()).getByLabelText('Type'), 'call')
    await user.type(within(dialog()).getByLabelText('Description'), 'Asked about pricing')
    await user.type(within(dialog()).getByLabelText(/Follow up on/), '2026-12-20')
    await user.click(within(dialog()).getByRole('button', { name: 'Log activity' }))
    expect(await screen.findByText('Asked about pricing')).toBeInTheDocument()
    expect(api.tables.activities.at(-1)).toMatchObject({
      type: 'call',
      contact_id: 1,
      follow_up_date: '2026-12-20',
    })
  })

  it('saves an activity with Ctrl+Enter in the description', async () => {
    const { user } = openPage('/contacts/1')
    await user.click(await screen.findByRole('button', { name: 'Log activity' }))
    await user.type(
      within(dialog()).getByLabelText('Description'),
      'Quick note{Control>}{Enter}{/Control}',
    )
    expect(await screen.findByText('Quick note')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('edits, marks done and deletes timeline entries', async () => {
    const { user, api } = openPage('/contacts/1')
    await user.click(await screen.findByRole('button', { name: 'Edit activity: Intro call' }))
    const description = within(dialog()).getByLabelText('Description')
    await user.clear(description)
    await user.type(description, 'Intro call with the team')
    await user.click(within(dialog()).getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Intro call with the team')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mark follow-up done: Send the quote' }))
    expect(await screen.findByText('Follow-up marked done')).toBeInTheDocument()
    expect(api.tables.activities.find((a) => a.id === 2)?.follow_up_done).toBe(true)

    await user.click(
      screen.getByRole('button', { name: 'Delete activity: Intro call with the team' }),
    )
    await confirmDelete(user)
    await waitFor(() =>
      expect(screen.queryByText('Intro call with the team')).not.toBeInTheDocument(),
    )
  })

  it('says when marking a follow-up done fails', async () => {
    const { user, api } = openPage('/contacts/1')
    api.failNext('PATCH', /^\/activities\/2$/, 500, { detail: 'Server error' })
    await user.click(
      await screen.findByRole('button', { name: 'Mark follow-up done: Send the quote' }),
    )
    expect(
      await screen.findByText('Could not mark the follow-up done. Try again.'),
    ).toBeInTheDocument()
  })

  it('adds a deal with the contact as main contact', async () => {
    const { user, api } = openPage('/contacts/1')
    await user.click(await screen.findByRole('button', { name: 'Add deal' }))
    expect(within(dialog()).getByLabelText(/Main contact/)).toHaveValue('1')
    await user.type(within(dialog()).getByLabelText('Name'), 'Acme support')
    await user.type(within(dialog()).getByLabelText('Value ($)'), '900')
    await user.click(within(dialog()).getByRole('button', { name: 'Add deal' }))
    expect(await screen.findByRole('link', { name: 'Acme support' })).toBeInTheDocument()
    expect(api.tables.deals.at(-1)).toMatchObject({ main_contact_id: 1, organization_id: 1 })
  })

  it('edits the contact and goes back to the list after deleting it', async () => {
    const { user } = openPage('/contacts/2')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.selectOptions(within(dialog()).getByLabelText('Status'), 'customer')
    await user.click(within(dialog()).getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Changes saved')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await confirmDelete(user)
    expect(await screen.findByRole('heading', { name: /^Contacts/ })).toBeInTheDocument()
  })

  it('says when the contact no longer exists', async () => {
    openPage('/contacts/99')
    expect(await screen.findByText('This contact no longer exists')).toBeInTheDocument()
  })
})

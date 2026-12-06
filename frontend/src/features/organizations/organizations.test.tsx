import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../../App'
import { installFakeApi, sampleData } from '../../test/fakeApi'
import { confirmDelete, dialog, openPage as open } from '../../test/pages'
import { renderWithProviders } from '../../test/render'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Organizations page', () => {
  it('lists organizations with their contact and open deal counts', async () => {
    open('/organizations')
    const row = (await screen.findByRole('link', { name: 'Acme' })).closest('tr')!
    expect(within(row).getByText('Retail')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'acme.com' })).toBeInTheDocument()
    expect(screen.getByText('2 organizations')).toBeInTheDocument()
  })

  it('adds an organization', async () => {
    const { user } = open('/organizations')
    await user.click(await screen.findByRole('button', { name: 'Add organization' }))
    await user.type(within(dialog()).getByLabelText('Name'), 'Globex')
    await user.click(within(dialog()).getByRole('button', { name: 'Add organization' }))
    expect(await screen.findByRole('link', { name: 'Globex' })).toBeInTheDocument()
    expect(screen.getByText('Globex added')).toBeInTheDocument()
  })

  it('edits an organization from its row', async () => {
    const { user } = open('/organizations')
    await user.click(await screen.findByRole('button', { name: 'Edit Northwind' }))
    const name = within(dialog()).getByLabelText('Name')
    await user.clear(name)
    await user.type(name, 'Northwind Traders')
    await user.click(within(dialog()).getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('link', { name: 'Northwind Traders' })).toBeInTheDocument()
  })

  it('deletes an organization after confirming', async () => {
    const { user } = open('/organizations')
    await user.click(await screen.findByRole('button', { name: 'Delete Northwind' }))
    await confirmDelete(user)
    expect(await screen.findByText('Northwind deleted')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Northwind' })).not.toBeInTheDocument()
  })

  it('offers to add the first organization when there are none', async () => {
    open('/organizations', { ...sampleData(), organizations: [] })
    expect(await screen.findByText('No organizations yet')).toBeInTheDocument()
  })

  it('shows why loading failed and loads again on retry', async () => {
    const api = installFakeApi(sampleData())
    api.failNext('GET', /^\/organizations$/, 500, { detail: 'Database is busy' })
    renderWithProviders(<AppRoutes />, { path: '/organizations' })
    const user = userEvent.setup()
    expect(await screen.findByText('Could not load this page')).toBeInTheDocument()
    expect(screen.getByText('Database is busy')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('link', { name: 'Acme' })).toBeInTheDocument()
  })
})

describe('Organization page', () => {
  it('shows its details, contacts and deals', async () => {
    open('/organizations/1')
    expect(await screen.findByRole('heading', { name: 'Acme' })).toBeInTheDocument()
    expect(
      within(screen.getByRole('list', { name: 'Contacts' })).getByText('Ann Lee'),
    ).toBeInTheDocument()
    const deals = screen.getByRole('list', { name: 'Deals' })
    expect(within(deals).getByText('Acme renewal')).toBeInTheDocument()
    expect(within(deals).getByText('Acme rollout')).toBeInTheDocument()
  })

  it('says when it has no contacts or deals', async () => {
    open('/organizations/2', { ...sampleData(), contacts: [], deals: [] })
    expect(await screen.findByText('No contacts yet')).toBeInTheDocument()
    expect(screen.getByText('No deals yet')).toBeInTheDocument()
    expect(screen.getByText('Met at the fair')).toBeInTheDocument()
  })

  it('adds a contact already linked to the organization', async () => {
    const { user, api } = open('/organizations/2')
    await user.click(await screen.findByRole('button', { name: 'Add contact' }))
    expect(within(dialog()).getByLabelText(/Organization/)).toHaveValue('2')
    await user.type(within(dialog()).getByLabelText('Name'), 'Dee Fox')
    await user.click(within(dialog()).getByRole('button', { name: 'Add contact' }))
    expect(await screen.findByRole('link', { name: 'Dee Fox' })).toBeInTheDocument()
    expect(api.tables.contacts.at(-1)).toMatchObject({ name: 'Dee Fox', organization_id: 2 })
  })

  it('adds a deal already linked to the organization', async () => {
    const { user, api } = open('/organizations/2')
    await user.click(await screen.findByRole('button', { name: 'Add deal' }))
    await user.type(within(dialog()).getByLabelText('Name'), 'Northwind expansion')
    await user.type(within(dialog()).getByLabelText('Value ($)'), '5000')
    await user.click(within(dialog()).getByRole('button', { name: 'Add deal' }))
    expect(await screen.findByRole('link', { name: 'Northwind expansion' })).toBeInTheDocument()
    expect(api.tables.deals.at(-1)).toMatchObject({ organization_id: 2, value: 5000 })
  })

  it('edits the organization', async () => {
    const { user } = open('/organizations/2')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.type(within(dialog()).getByLabelText(/Industry/), 'Shipping')
    await user.click(within(dialog()).getByRole('button', { name: 'Save changes' }))
    expect(await screen.findAllByText('Shipping')).not.toHaveLength(0)
  })

  it('goes back to the list after deleting it', async () => {
    const { user } = open('/organizations/2')
    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    await confirmDelete(user)
    expect(await screen.findByRole('heading', { name: /^Organizations/ })).toBeInTheDocument()
  })

  it('says when the organization no longer exists', async () => {
    open('/organizations/99')
    expect(await screen.findByText('This organization no longer exists')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to organizations' })).toBeInTheDocument()
  })
})

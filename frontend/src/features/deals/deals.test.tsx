import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { sampleData } from '../../test/fakeApi'
import { confirmDelete, dialog, openPage } from '../../test/pages'

afterEach(() => {
  vi.unstubAllGlobals()
})

const rowOf = async (name: string) => (await screen.findByRole('link', { name })).closest('tr')!

describe('Deals page', () => {
  it('lists deals with stage, late chip and expected revenue for open deals only', async () => {
    openPage('/deals')
    expect(within(await rowOf('Northwind pilot')).getByText('Late')).toBeInTheDocument()
    expect(within(await rowOf('Acme rollout')).getByText('-')).toBeInTheDocument()
    expect(within(await rowOf('Acme renewal')).getByText('Proposal')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Deals/ })).toHaveTextContent('2 open')
  })

  it('offers to add the first deal when there are none', async () => {
    openPage('/deals', { ...sampleData(), deals: [] })
    expect(await screen.findByText('No deals yet')).toBeInTheDocument()
  })

  it('adds a won deal with a reason', async () => {
    const { user, api } = openPage('/deals')
    await user.click(await screen.findByRole('button', { name: 'Add deal' }))
    await user.type(within(dialog()).getByLabelText('Name'), 'Northwind support')
    await user.selectOptions(within(dialog()).getByLabelText('Organization'), 'Northwind')
    // Contacts at the chosen organization are listed first.
    const contactOptions = within(within(dialog()).getByLabelText(/Main contact/)).getAllByRole(
      'option',
    )
    expect(contactOptions[1]).toHaveTextContent('Bo Chen (Northwind)')
    await user.selectOptions(within(dialog()).getByLabelText('Stage'), 'won')
    expect(within(dialog()).getByText(/The main contact becomes a customer/)).toBeInTheDocument()
    expect(within(dialog()).getByLabelText('Probability (%)')).toHaveValue('100')
    await user.type(within(dialog()).getByLabelText('Value ($)'), '2500')
    await user.type(within(dialog()).getByLabelText(/Reason won/), 'Quick decision')
    await user.click(within(dialog()).getByRole('button', { name: 'Add deal' }))
    expect(await screen.findByRole('link', { name: 'Northwind support' })).toBeInTheDocument()
    expect(api.requests.find((r) => r.method === 'POST')?.body).toMatchObject({
      stage: 'won',
      closed_reason: 'Quick decision',
      probability: null,
    })
  })

  it('says a deal needs an organization when there are none', async () => {
    const { user } = openPage('/deals', { ...sampleData(), organizations: [] })
    await user.click(await screen.findByRole('button', { name: 'Add deal' }))
    expect(within(dialog()).getByText(/A deal needs an organization/)).toBeInTheDocument()
  })

  it('edits a deal and drops the reason when it is open again', async () => {
    const { user, api } = openPage('/deals')
    await user.click(await screen.findByRole('button', { name: 'Edit Acme rollout' }))
    expect(within(dialog()).getByLabelText(/Reason won/)).toHaveValue('Best price')
    await user.selectOptions(within(dialog()).getByLabelText('Stage'), 'negotiation')
    expect(within(dialog()).queryByLabelText(/Reason/)).not.toBeInTheDocument()
    const probability = within(dialog()).getByLabelText(/Probability/)
    await user.clear(probability)
    await user.type(probability, '70')
    await user.click(within(dialog()).getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Changes saved')).toBeInTheDocument()
    expect(api.requests.find((r) => r.method === 'PATCH')?.body).toMatchObject({
      stage: 'negotiation',
      probability: 70,
      closed_reason: null,
    })
  })

  it('deletes a deal from its row', async () => {
    const { user } = openPage('/deals')
    await user.click(await screen.findByRole('button', { name: 'Delete Northwind pilot' }))
    await confirmDelete(user)
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Northwind pilot' })).not.toBeInTheDocument(),
    )
  })
})

describe('Deal page', () => {
  it('shows a won deal with its reason', async () => {
    openPage('/deals/3')
    expect(await screen.findByRole('heading', { name: 'Acme rollout' })).toBeInTheDocument()
    expect(screen.getByText('Reason won')).toBeInTheDocument()
    expect(screen.getByText('Best price')).toBeInTheDocument()
    expect(screen.getByText('Nothing logged yet')).toBeInTheDocument()
  })

  it('shows a late open deal with its links and timeline', async () => {
    openPage('/deals/2')
    expect(await screen.findByRole('heading', { name: 'Northwind pilot' })).toBeInTheDocument()
    expect(screen.getByText('Late')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Northwind' })).toHaveAttribute(
      'href',
      '/organizations/2',
    )
    expect(screen.getByRole('link', { name: 'Bo Chen' })).toHaveAttribute('href', '/contacts/2')
  })

  it('shows a deal without organization, contact or close date', async () => {
    const data = sampleData()
    data.deals[1] = {
      ...data.deals[1],
      organization_id: null,
      main_contact_id: null,
      close_date: null,
    }
    openPage('/deals/2', data)
    expect(await screen.findByText('No organization')).toBeInTheDocument()
    expect(screen.getAllByText('None')).toHaveLength(2)
  })

  it('lists stage changes without edit buttons and logs activity on the deal', async () => {
    const { user, api } = openPage('/deals/1')
    expect(await screen.findByText('Stage changed from New to Proposal')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Edit activity/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Log activity' }))
    await user.type(within(dialog()).getByLabelText('Description'), 'Sent the contract')
    await user.click(within(dialog()).getByRole('button', { name: 'Log activity' }))
    expect(await screen.findByText('Sent the contract')).toBeInTheDocument()
    expect(api.tables.activities.at(-1)).toMatchObject({ deal_id: 1 })
  })

  it('edits the deal and goes back to the list after deleting it', async () => {
    const { user } = openPage('/deals/1')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.selectOptions(within(dialog()).getByLabelText('Stage'), 'lost')
    expect(within(dialog()).getByLabelText(/Reason lost/)).toBeInTheDocument()
    await user.click(within(dialog()).getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Reason lost')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await confirmDelete(user)
    expect(await screen.findByRole('heading', { name: /^Deals/ })).toBeInTheDocument()
  })

  it('says when the deal no longer exists', async () => {
    openPage('/deals/99')
    expect(await screen.findByText('This deal no longer exists')).toBeInTheDocument()
  })
})

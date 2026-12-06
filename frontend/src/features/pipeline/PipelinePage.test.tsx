import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dialog, openPage } from '../../test/pages'

afterEach(() => {
  vi.unstubAllGlobals()
})

const column = (name: string) => screen.getByRole('region', { name: `${name} column` })

describe('Pipeline page', () => {
  it('shows a column per stage with its deals and the open totals', async () => {
    openPage('/pipeline')
    expect(
      await screen.findByRole('button', { name: 'Acme renewal, Proposal' }),
    ).toBeInTheDocument()
    expect(within(column('Proposal')).getByText('Acme renewal')).toBeInTheDocument()
    expect(within(column('Won')).getByText('Acme rollout')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Pipeline/ })).toHaveTextContent('2 open deals')
    expect(screen.getByLabelText(/^Proposal: 1 deals/)).toBeInTheDocument()
  })

  it('has Add deal in open columns only', async () => {
    openPage('/pipeline')
    await screen.findByRole('button', { name: 'Acme renewal, Proposal' })
    expect(within(column('New')).getByRole('button', { name: 'Add deal' })).toBeInTheDocument()
    expect(
      within(column('Won')).queryByRole('button', { name: 'Add deal' }),
    ).not.toBeInTheDocument()
  })

  it('adds a deal to the column it was asked from', async () => {
    const { user } = openPage('/pipeline')
    await screen.findByRole('button', { name: 'Acme renewal, Proposal' })
    await user.click(within(column('Negotiation')).getByRole('button', { name: 'Add deal' }))
    expect(within(dialog()).getByLabelText('Stage')).toHaveValue('negotiation')
  })

  it('opens a deal when its card is clicked or Enter is pressed on it', async () => {
    const { user } = openPage('/pipeline')
    await user.click(await screen.findByRole('button', { name: 'Northwind pilot, New' }))
    expect(await screen.findByRole('heading', { name: 'Northwind pilot' })).toBeInTheDocument()
  })

  it('opens a deal with Enter', async () => {
    const { user } = openPage('/pipeline')
    const card = await screen.findByRole('button', { name: 'Acme renewal, Proposal' })
    card.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('heading', { name: 'Acme renewal' })).toBeInTheDocument()
  })
})

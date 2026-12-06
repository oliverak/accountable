import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeDeal } from '../../test/factories'
import { renderWithProviders } from '../../test/render'
import { DealCard } from './DealCard'

describe('DealCard', () => {
  it('shows name, organization, value, ring and initials', () => {
    renderWithProviders(
      <DealCard deal={makeDeal({ name: 'Acme renewal', value: 12500, probability: 25 })} />,
    )
    expect(screen.getByText('Acme renewal')).toBeInTheDocument()
    expect(screen.getByText('Acme')).toBeInTheDocument()
    expect(screen.getByText('$12,500')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '25% probability' })).toBeInTheDocument()
    expect(screen.getByLabelText('Ann Lee')).toHaveTextContent('AL')
  })

  it('shows the close date as a late chip only for a late open deal', () => {
    const { container, unmount } = renderWithProviders(
      <DealCard deal={makeDeal({ close_date: '2026-11-23', is_late: true })} />,
    )
    expect(container.querySelector('.chip-late')).toHaveTextContent('Nov 23')
    unmount()

    const onTime = renderWithProviders(<DealCard deal={makeDeal({ close_date: '2027-01-15' })} />)
    expect(onTime.container.querySelector('.chip-late')).toBeNull()
    expect(screen.getByText('Jan 15')).toBeInTheDocument()
  })

  it('shows closed deals compactly, without ring, initials or late chip', () => {
    const { container } = renderWithProviders(
      <DealCard deal={makeDeal({ stage: 'won', probability: 100, close_date: '2026-10-02' })} />,
    )
    expect(container.querySelector('.deal-card.closed')).not.toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.queryByLabelText('Ann Lee')).toBeNull()
    expect(container.querySelector('.chip-late')).toBeNull()
    expect(screen.getByText('Oct 2')).toBeInTheDocument()
  })

  it('says when a deal has no organization', () => {
    renderWithProviders(
      <DealCard deal={makeDeal({ organization_id: null, organization_name: null })} />,
    )
    expect(screen.getByText('No organization')).toBeInTheDocument()
  })
})

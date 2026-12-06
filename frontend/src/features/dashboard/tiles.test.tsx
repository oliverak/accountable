import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Dashboard } from '../../api/types'
import { renderWithProviders } from '../../test/render'
import { DealsClosedTile } from './DealsClosedTile'
import { ExpectedRevenueTile } from './ExpectedRevenueTile'
import { FollowUpsTile } from './FollowUpsTile'
import { FunnelTile } from './FunnelTile'
import { OpenPipelineTile } from './OpenPipelineTile'
import { RecentActivityTile } from './RecentActivityTile'
import { RevenueTile } from './RevenueTile'

const zero = { won_value: 0, won_count: 0, lost_count: 0, win_rate: null }

// What the API returns for an empty database (backend test_empty_database_gives_zeros).
const empty: Dashboard = {
  today: '2026-12-05',
  revenue: { ...zero, previous: zero },
  months: Array.from({ length: 12 }, (_, i) => ({
    month: `2026-${String(i + 1).padStart(2, '0')}`,
    revenue_won: 0,
    deals_won: 0,
    deals_lost: 0,
  })),
  open: {
    value: 0,
    count: 0,
    late_count: 0,
    expected_revenue: 0,
    by_stage: (['new', 'qualified', 'proposal', 'negotiation'] as const).map((stage) => ({
      stage,
      label: stage,
      count: 0,
      value: 0,
      expected_revenue: 0,
    })),
    closing_soon: [],
  },
  funnel: (['new', 'qualified', 'proposal', 'negotiation', 'won'] as const).map((stage, i) => ({
    stage,
    label: stage,
    count: 0,
    value: 0,
    share_of_previous: i === 0 ? null : 0,
  })),
  follow_ups: [],
  recent_activity: [],
}

describe('dashboard tiles with no data', () => {
  it('Revenue won says nothing has closed, with no chart', () => {
    const { container } = renderWithProviders(
      <RevenueTile revenue={empty.revenue} months={empty.months} />,
    )
    expect(screen.getByText('No deals closed yet')).toBeInTheDocument()
    expect(container.querySelector('.recharts-wrapper')).toBeNull()
  })

  it('Open pipeline offers to add a deal', () => {
    renderWithProviders(<OpenPipelineTile open={empty.open} />)
    expect(screen.getByText('No open deals')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add deal' })).toHaveAttribute('href', '/pipeline')
  })

  it('Expected revenue says nothing is expected', () => {
    renderWithProviders(<ExpectedRevenueTile open={empty.open} />)
    expect(screen.getByText('Nothing expected yet')).toBeInTheDocument()
  })

  it('Sales funnel has no bands', () => {
    const { container } = renderWithProviders(<FunnelTile funnel={empty.funnel} />)
    expect(screen.getByText('No deals yet')).toBeInTheDocument()
    expect(container.querySelector('svg.funnel')).toBeNull()
  })

  it('Deals closed has no bars and no legend', () => {
    const { container } = renderWithProviders(<DealsClosedTile months={empty.months} />)
    expect(screen.getByText('No deals closed yet')).toBeInTheDocument()
    expect(container.querySelector('.chart-legend')).toBeNull()
  })

  it('Follow-ups says none are due and where to add one', () => {
    renderWithProviders(<FollowUpsTile followUps={[]} />)
    expect(screen.getByText('No follow-ups due')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to contacts' })).toBeInTheDocument()
  })

  it('Recent activity says there is none yet', () => {
    renderWithProviders(<RecentActivityTile activities={[]} />)
    expect(screen.getByText('No activity yet')).toBeInTheDocument()
  })
})

describe('dashboard tiles with data', () => {
  it('Revenue won says when there is nothing to compare with', () => {
    renderWithProviders(
      <RevenueTile
        revenue={{
          won_value: 945000,
          won_count: 12,
          lost_count: 6,
          win_rate: 2 / 3,
          previous: zero,
        }}
        months={empty.months.map((m, i) => ({
          ...m,
          revenue_won: i === 7 ? 120000 : 50000,
          deals_won: 1,
        }))}
      />,
    )
    expect(screen.getByTestId('revenue-won')).toHaveTextContent('$945,000')
    expect(screen.getByTestId('win-rate')).toHaveTextContent('67%')
    expect(screen.getAllByText('No earlier data to compare')).toHaveLength(2)
  })

  it('Recent activity marks entries whose record was deleted', () => {
    renderWithProviders(
      <RecentActivityTile
        activities={[
          {
            id: 1,
            type: 'call',
            description: 'Intro call',
            occurred_at: '2026-12-04T09:00:00Z',
            contact_id: null,
            contact_name: null,
            deal_id: null,
            deal_name: null,
            subject_label: 'Ann Lee',
            follow_up_date: null,
            follow_up_done: false,
            created_at: '2026-12-04T09:00:00Z',
            updated_at: '2026-12-04T09:00:00Z',
          },
        ]}
      />,
    )
    expect(screen.getByText('Ann Lee (deleted)')).toBeInTheDocument()
  })
})

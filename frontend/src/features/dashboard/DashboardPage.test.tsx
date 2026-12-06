import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Dashboard, FollowUp } from '../../api/types'
import { AppRoutes } from '../../App'
import { activity, installFakeApi, sampleData } from '../../test/fakeApi'
import { makeDeal } from '../../test/factories'
import { openPage } from '../../test/pages'
import { renderWithProviders } from '../../test/render'

afterEach(() => {
  vi.unstubAllGlobals()
})

const followUp = (id: number, due_state: FollowUp['due_state'], extra = {}): FollowUp => ({
  ...activity({ id, description: `Follow-up ${id}`, contact_id: 1, contact_name: 'Ann Lee' }),
  follow_up_date: '2026-12-10',
  due_state,
  due_in_days: due_state === 'overdue' ? -2 : due_state === 'today' ? 0 : 5,
  ...extra,
})

function dashboard(): Dashboard {
  const closed = { won_value: 90000, won_count: 6, lost_count: 2, win_rate: 0.75 }
  return {
    today: '2026-12-05',
    revenue: {
      ...closed,
      previous: { won_value: 60000, won_count: 7, lost_count: 3, win_rate: 0.7 },
    },
    months: Array.from({ length: 12 }, (_, i) => ({
      month: `2026-${String(i + 1).padStart(2, '0')}`,
      revenue_won: i === 4 ? 30000 : 5000,
      deals_won: i % 2,
      deals_lost: i === 3 ? 1 : 0,
    })),
    open: {
      value: 50000,
      count: 4,
      late_count: 1,
      expected_revenue: 20000,
      by_stage: [
        { stage: 'new', label: 'New', count: 2, value: 20000, expected_revenue: 2000 },
        { stage: 'qualified', label: 'Qualified', count: 0, value: 0, expected_revenue: 0 },
        { stage: 'proposal', label: 'Proposal', count: 2, value: 30000, expected_revenue: 18000 },
        { stage: 'negotiation', label: 'Negotiation', count: 0, value: 0, expected_revenue: 0 },
      ],
      closing_soon: [makeDeal({ id: 1, name: 'Acme renewal', close_date: '2026-12-12' })],
    },
    funnel: [
      { stage: 'new', label: 'New', count: 6, value: 140000, share_of_previous: null },
      { stage: 'qualified', label: 'Qualified', count: 4, value: 120000, share_of_previous: 0.86 },
      { stage: 'proposal', label: 'Proposal', count: 4, value: 120000, share_of_previous: 1 },
      {
        stage: 'negotiation',
        label: 'Negotiation',
        count: 2,
        value: 90000,
        share_of_previous: 0.75,
      },
      { stage: 'won', label: 'Won', count: 6, value: 90000, share_of_previous: 1 },
    ],
    follow_ups: [
      followUp(1, 'overdue'),
      followUp(2, 'today', {
        contact_id: null,
        contact_name: null,
        deal_id: 1,
        deal_name: 'Acme renewal',
      }),
      ...[3, 4, 5, 6, 7].map((id) => followUp(id, 'upcoming')),
    ],
    recent_activity: [
      activity({ id: 9, description: 'Signed', deal_id: 1, deal_name: 'Acme renewal' }),
    ],
  }
}

function openDashboard(data = dashboard()) {
  return openPage('/', { ...sampleData(), dashboard: data })
}

describe('Dashboard page', () => {
  it('shows revenue compared with the year before', async () => {
    openDashboard()
    expect(await screen.findByTestId('revenue-won')).toHaveTextContent('$90,000')
    expect(screen.getByText('+50% vs prior 12 months')).toBeInTheDocument()
    expect(screen.getByText('-1 vs prior 12 months')).toBeInTheDocument()
    expect(screen.getByTestId('win-rate')).toHaveTextContent('75%')
  })

  it('shows open pipeline, expected revenue and the deals closing soonest', async () => {
    openDashboard()
    expect(await screen.findByTestId('open-value')).toHaveTextContent('$50,000')
    expect(screen.getByRole('link', { name: '1 late' })).toHaveAttribute('href', '/pipeline')
    expect(screen.getByTestId('expected-revenue')).toHaveTextContent('$20,000')
    expect(screen.getByRole('img', { name: '40% of open value' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Acme renewal' }).length).toBeGreaterThan(0)
  })

  it('shows the funnel with each stage against the one before', async () => {
    openDashboard()
    await screen.findByText('Sales funnel')
    expect(screen.getByText('6 deals')).toBeInTheDocument()
    expect(screen.getByText('86% of previous')).toBeInTheDocument()
  })

  it('lists deals closed by month for screen readers', async () => {
    openDashboard()
    const table = await screen.findByRole('table', { name: 'Deals won and lost by month' })
    expect(within(table).getAllByRole('row')).toHaveLength(13)
  })

  it('shows the first follow-ups, all of them on request, and marks one done', async () => {
    const { user, api } = openDashboard()
    const list = await screen.findByRole('list', { name: 'Open follow-ups' })
    expect(screen.getByText('1 overdue · 1 today · 5 upcoming')).toBeInTheDocument()
    expect(within(list).getAllByRole('listitem')).toHaveLength(6)
    await user.click(screen.getByRole('button', { name: 'Show all 7' }))
    expect(within(list).getAllByRole('listitem')).toHaveLength(7)
    await user.click(screen.getByRole('button', { name: 'Show fewer' }))

    await user.click(screen.getByRole('button', { name: 'Mark done: Follow-up 1' }))
    expect(await screen.findByText('Follow-up marked done')).toBeInTheDocument()
    expect(api.requests.find((r) => r.method === 'PATCH')?.body).toEqual({ follow_up_done: true })
  })

  it('says when marking a follow-up done fails', async () => {
    const { user, api } = openDashboard()
    api.failNext('PATCH', /^\/activities\/1$/, 500, { detail: 'Server error' })
    await user.click(await screen.findByRole('button', { name: 'Mark done: Follow-up 1' }))
    expect(
      await screen.findByText('Could not mark the follow-up done. Try again.'),
    ).toBeInTheDocument()
  })

  it('shows recent activity linked to its deal', async () => {
    openDashboard()
    const recent = await screen.findByRole('list', { name: 'Recent activity' })
    expect(within(recent).getByRole('link', { name: 'Acme renewal' })).toHaveAttribute(
      'href',
      '/deals/1',
    )
  })

  it('says when the dashboard could not load', async () => {
    const api = installFakeApi({ dashboard: dashboard() })
    api.failNext('GET', /^\/dashboard$/, 500, { detail: 'Database is busy' })
    renderWithProviders(<AppRoutes />, { path: '/' })
    expect(await screen.findByText('Database is busy')).toBeInTheDocument()
  })
})

import type { ContactStatus, Deal, Stage } from '../api/types'

export const STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
export const OPEN_STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation']
export const CLOSED_STAGES: Stage[] = ['won', 'lost']

export const STAGE_LABELS: Record<Stage, string> = {
  new: 'New',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
}

/** Rule C3 */
export const DEFAULT_PROBABILITY: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
}

/** Stage colors (spec 7.1, concern 2). Always shown with the stage name (concern 14). */
export const STAGE_COLORS: Record<Stage, string> = {
  new: 'var(--sea-green)',
  qualified: 'var(--marigold)',
  proposal: 'var(--coral)',
  negotiation: 'var(--cerulean)',
  won: 'var(--won-tint)',
  lost: 'var(--lost-tint)',
}

export const STATUS_LABELS: Record<ContactStatus, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  customer: 'Customer',
}

export const STATUS_COLORS: Record<ContactStatus, string> = {
  lead: 'var(--marigold)',
  qualified: 'var(--cerulean)',
  customer: 'var(--sea-green)',
}

export const isOpen = (stage: Stage) => OPEN_STAGES.includes(stage)
export const isClosed = (stage: Stage) => CLOSED_STAGES.includes(stage)

/** Rule C5: an open deal whose close date is before today. Dates are YYYY-MM-DD. */
export function isLate(deal: Pick<Deal, 'stage' | 'close_date'>, today: string): boolean {
  return isOpen(deal.stage) && deal.close_date !== null && deal.close_date < today
}

const toCents = (dollars: number) => Math.round(dollars * 100)

/** Rule C6 for one deal, rounded half up to the cent like the backend. */
export function expectedRevenue(value: number, probability: number): number {
  return Math.floor((toCents(value) * probability + 50) / 100) / 100
}

export interface Totals {
  count: number
  total_value: number
  expected_revenue: number
}

/** Count, value and expected revenue of a column. Expected revenue counts open deals only. */
export function columnTotals(deals: Pick<Deal, 'stage' | 'value' | 'probability'>[]): Totals {
  let value = 0
  let expected = 0
  for (const deal of deals) {
    value += toCents(deal.value)
    if (isOpen(deal.stage)) expected += toCents(expectedRevenue(deal.value, deal.probability))
  }
  return { count: deals.length, total_value: value / 100, expected_revenue: expected / 100 }
}

export interface BoardTotals {
  open_count: number
  open_value: number
  open_expected_revenue: number
  late_count: number
}

type DealFigures = Pick<Deal, 'stage' | 'value' | 'probability' | 'close_date'>

export function boardTotals(
  columns: { stage: Stage; deals: DealFigures[] }[],
  today: string,
): BoardTotals {
  const open = columns.filter((c) => isOpen(c.stage)).flatMap((c) => c.deals)
  const totals = columnTotals(open)
  return {
    open_count: totals.count,
    open_value: totals.total_value,
    open_expected_revenue: totals.expected_revenue,
    late_count: open.filter((d) => isLate(d, today)).length,
  }
}

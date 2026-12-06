import { describe, expect, it } from 'vitest'
import type { Stage } from '../api/types'
import { DEFAULT_PROBABILITY, boardTotals, columnTotals, expectedRevenue, isLate } from './deals'

const TODAY = '2026-12-05'
const d = (stage: Stage, value: number, probability: number, close_date: string | null = null) => ({
  stage,
  value,
  probability,
  close_date,
})

describe('late rule (C5)', () => {
  it('is late only when open and the close date is before today', () => {
    expect(isLate(d('proposal', 1, 50, '2026-12-04'), TODAY)).toBe(true)
    expect(isLate(d('proposal', 1, 50, '2026-12-05'), TODAY)).toBe(false)
    expect(isLate(d('proposal', 1, 50, null), TODAY)).toBe(false)
    expect(isLate(d('won', 1, 100, '2026-01-01'), TODAY)).toBe(false)
    expect(isLate(d('lost', 1, 0, '2026-01-01'), TODAY)).toBe(false)
  })
})

describe('expected revenue (C6)', () => {
  it('is value times probability, rounded to the cent', () => {
    expect(expectedRevenue(10000, 25)).toBe(2500)
    expect(expectedRevenue(12500.55, 50)).toBe(6250.28)
    expect(expectedRevenue(999, 0)).toBe(0)
  })
})

describe('totals', () => {
  it('sums a column, counting expected revenue on open deals only', () => {
    expect(columnTotals([d('new', 1000, 10), d('new', 2000.1, 10)])).toEqual({
      count: 2,
      total_value: 3000.1,
      expected_revenue: 300.01,
    })
    expect(columnTotals([d('won', 5000, 100)])).toEqual({
      count: 1,
      total_value: 5000,
      expected_revenue: 0,
    })
    expect(columnTotals([])).toEqual({ count: 0, total_value: 0, expected_revenue: 0 })
  })

  it('totals the open part of the board', () => {
    const columns = [
      { stage: 'new' as Stage, deals: [d('new', 1000, 10, '2026-12-01')] },
      { stage: 'proposal' as Stage, deals: [d('proposal', 2000, 50)] },
      { stage: 'won' as Stage, deals: [d('won', 9000, 100)] },
    ]
    expect(boardTotals(columns, TODAY)).toEqual({
      open_count: 2,
      open_value: 3000,
      open_expected_revenue: 1100,
      late_count: 1,
    })
  })
})

describe('stage defaults (C3)', () => {
  it('matches the spec', () => {
    expect(DEFAULT_PROBABILITY).toEqual({
      new: 10,
      qualified: 25,
      proposal: 50,
      negotiation: 75,
      won: 100,
      lost: 0,
    })
  })
})

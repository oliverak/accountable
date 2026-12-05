import type { Deal, Pipeline, Stage } from '../api/types'
import { boardTotals, columnTotals, STAGES, STAGE_LABELS } from '../lib/deals'

let nextId = 1

export function makeDeal(overrides: Partial<Deal> = {}): Deal {
  const id = overrides.id ?? nextId++
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    organization_name: 'Acme',
    main_contact_id: 1,
    main_contact_name: 'Ann Lee',
    stage: 'new',
    value: 1000,
    probability: 10,
    expected_revenue: 100,
    close_date: '2027-01-15',
    closed_reason: null,
    position: 0,
    is_late: false,
    created_at: '2026-11-01T09:00:00Z',
    updated_at: '2026-11-01T09:00:00Z',
    ...overrides,
  }
}

export function makeBoard(byStage: Partial<Record<Stage, Deal[]>>, today = '2026-12-05'): Pipeline {
  const columns = STAGES.map((stage) => {
    const deals = (byStage[stage] ?? []).map((d, position) => ({ ...d, stage, position }))
    return { stage, label: STAGE_LABELS[stage], deals, ...columnTotals(deals) }
  })
  return { columns, ...boardTotals(columns, today) }
}

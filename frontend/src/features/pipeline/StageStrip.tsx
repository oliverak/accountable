import type { Deal, Stage } from '../../api/types'
import { OPEN_STAGES, STAGE_COLORS, STAGE_LABELS, boardTotals, columnTotals } from '../../lib/deals'
import { formatMoneyShort } from '../../lib/format'

type Props = { columns: { stage: Stage; deals: Deal[] }[]; today: string }

/** P4: one segment per open stage, then the open totals. Figures come from the cache, so they move with the cards. */
export function StageStrip({ columns, today }: Props) {
  const board = boardTotals(columns, today)
  return (
    <div className="stage-strip" aria-label="Open pipeline by stage">
      {OPEN_STAGES.map((stage) => {
        const totals = columnTotals(columns.find((c) => c.stage === stage)?.deals ?? [])
        return (
          <div
            key={stage}
            className="strip-segment"
            data-stage={stage}
            style={{ background: STAGE_COLORS[stage] }}
            aria-label={`${STAGE_LABELS[stage]}: ${totals.count} deals, ${formatMoneyShort(totals.total_value)}, expected ${formatMoneyShort(totals.expected_revenue)}`}
          >
            <div className="strip-label">
              {STAGE_LABELS[stage]} · <span className="num">{totals.count}</span>
            </div>
            <div className="strip-value num">{formatMoneyShort(totals.total_value)}</div>
            <div className="strip-expected num">
              Exp. {formatMoneyShort(totals.expected_revenue)}
            </div>
          </div>
        )
      })}
      <div className="strip-segment strip-total" data-stage="total">
        <div className="strip-label">
          Open pipeline · <span className="num">{board.open_count}</span>
        </div>
        <div className="strip-value num" data-testid="open-value">
          {formatMoneyShort(board.open_value)}
        </div>
        <div className="strip-expected num" data-testid="open-expected">
          Exp. {formatMoneyShort(board.open_expected_revenue)}
        </div>
      </div>
    </div>
  )
}

import { Link } from 'react-router'
import type { Dashboard } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { STAGE_COLORS } from '../../lib/deals'
import { formatMoney, formatMoneyShort, plural } from '../../lib/format'

/** D1 and D4: open value, deal and late counts, and value per open stage. */
export function OpenPipelineTile({ open }: { open: Dashboard['open'] }) {
  return (
    <section className="tile kpi-tile" aria-labelledby="open-title">
      <h2 id="open-title" className="kpi-label">
        Open pipeline
      </h2>
      {open.count === 0 ? (
        <EmptyState
          compact
          title="No open deals"
          action={
            <Link className="btn btn-primary btn-small" to="/pipeline">
              Add deal
            </Link>
          }
        />
      ) : (
        <>
          <div className="kpi-value num" data-testid="open-value">
            {formatMoney(open.value)}
          </div>
          <div className="kpi-sub">
            {plural(open.count, 'deal')}
            {open.late_count > 0 ? (
              <>
                {' · '}
                <Link className="late-link" to="/pipeline">
                  {open.late_count} late
                </Link>
              </>
            ) : null}
          </div>
          <div className="stage-meter" role="img" aria-label="Open value by stage">
            {open.by_stage
              .filter((s) => s.value > 0)
              .map((s) => (
                <span
                  key={s.stage}
                  style={{ flexGrow: s.value, background: STAGE_COLORS[s.stage] }}
                  title={`${s.label}: ${formatMoney(s.value)}`}
                />
              ))}
          </div>
          <ul className="stage-legend">
            {open.by_stage.map((s) => (
              <li key={s.stage}>
                <span>
                  <i style={{ background: STAGE_COLORS[s.stage] }} aria-hidden="true" />
                  {s.label}
                </span>
                <span className="num" title={formatMoney(s.value)}>
                  {formatMoneyShort(s.value)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

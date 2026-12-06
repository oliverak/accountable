import { Link } from 'react-router'
import type { Dashboard } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { Money } from '../../components/Money'
import { formatMoney, formatShortDate } from '../../lib/format'

/** D1 and C6: expected revenue of open deals, its share of open value, and the deals closing soonest. */
export function ExpectedRevenueTile({ open }: { open: Dashboard['open'] }) {
  const share = open.value > 0 ? open.expected_revenue / open.value : 0
  return (
    <section className="tile kpi-tile" aria-labelledby="expected-title">
      <h2 id="expected-title" className="kpi-label">
        Expected revenue
      </h2>
      {open.count === 0 ? (
        <EmptyState
          compact
          title="Nothing expected yet"
          text="Open deals and their probability add up here."
        />
      ) : (
        <>
          <div className="kpi-value num" data-testid="expected-revenue">
            {formatMoney(open.expected_revenue)}
          </div>
          <div className="kpi-sub">Open value x probability of close</div>
          <div
            className="share-meter"
            role="img"
            aria-label={`${Math.round(share * 100)}% of open value`}
            title={`${Math.round(share * 100)}% of open value`}
          >
            <span style={{ width: `${share * 100}%` }} />
          </div>
          {open.closing_soon.length > 0 ? (
            <>
              <div className="kpi-list-title">Closing soonest</div>
              <ul className="closing-list">
                {open.closing_soon.slice(0, 3).map((deal) => (
                  <li key={deal.id}>
                    <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
                    <span className="num muted">{formatShortDate(deal.close_date)}</span>
                    <span className="num">
                      <Money value={deal.expected_revenue} short />
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </>
      )}
    </section>
  )
}

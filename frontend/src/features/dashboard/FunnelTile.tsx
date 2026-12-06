import type { Dashboard } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { STAGE_COLORS } from '../../lib/deals'
import { formatMoney, formatMoneyShort, formatPercent, plural } from '../../lib/format'

const WIDTH = 700
const HEIGHT = 150
const GAP = 2

/**
 * D4 and concern 7: a tapered band per stage, New to Won, sized by the value of deals
 * at that stage or later (Lost excluded). Each band's name and figures sit under it,
 * since Marigold and Coral are hard to tell apart by color alone (concern 14).
 */
export function FunnelTile({ funnel }: { funnel: Dashboard['funnel'] }) {
  const max = funnel[0]?.value ?? 0
  const step = WIDTH / funnel.length
  const height = (value: number) => (max > 0 ? Math.max((value / max) * HEIGHT, 4) : 0)

  return (
    <section className="tile" aria-labelledby="funnel-title" style={{ gridColumn: 'span 7' }}>
      <header className="tile-header">
        <div>
          <h2 id="funnel-title">Sales funnel</h2>
          <div className="tile-subtitle">Value of deals at each stage or beyond, Lost excluded</div>
        </div>
      </header>
      {max === 0 ? (
        <EmptyState
          compact
          title="No deals yet"
          text="The funnel fills in as deals move through the stages."
        />
      ) : (
        <>
          <svg
            className="funnel"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            width="100%"
            height={HEIGHT}
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            {funnel.map((stage, i) => {
              const h0 = height(stage.value)
              const h1 = i + 1 < funnel.length ? height(funnel[i + 1].value) : h0
              const x0 = i * step + (i > 0 ? GAP / 2 : 0)
              const x1 = (i + 1) * step - (i + 1 < funnel.length ? GAP / 2 : 0)
              return (
                <path
                  key={stage.stage}
                  d={`M${x0},${(HEIGHT - h0) / 2} L${x1},${(HEIGHT - h1) / 2} L${x1},${(HEIGHT + h1) / 2} L${x0},${(HEIGHT + h0) / 2}Z`}
                  fill={STAGE_COLORS[stage.stage]}
                >
                  <title>{`${stage.label}: ${plural(stage.count, 'deal')}, ${formatMoney(stage.value)}`}</title>
                </path>
              )
            })}
          </svg>
          <ol className="funnel-labels">
            {funnel.map((stage, i) => (
              <li key={stage.stage}>
                <span className="funnel-name">
                  <i style={{ background: STAGE_COLORS[stage.stage] }} aria-hidden="true" />
                  {stage.label}
                </span>
                <b className="num" title={formatMoney(stage.value)}>
                  {formatMoneyShort(stage.value)}
                </b>
                <span className="funnel-share num">
                  {i === 0
                    ? plural(stage.count, 'deal')
                    : `${formatPercent(stage.share_of_previous)} of previous`}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Dashboard } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import {
  formatChange,
  formatMoney,
  formatMoneyShort,
  formatPercent,
  monthLong,
  monthShort,
} from '../../lib/format'
import { ChartTooltipBox } from './ChartTooltip'

const AXIS = { fill: 'var(--hero-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }

type Props = { revenue: Dashboard['revenue']; months: Dashboard['months'] }

/** D1 and D2 on the one dark tile: revenue won, deals won, win rate, and revenue by month. */
export function RevenueTile({ revenue, months }: Props) {
  const previous = revenue.previous
  const hasPrevious = previous.won_count + previous.lost_count > 0
  const nothingClosed = revenue.won_count + revenue.lost_count === 0
  const peak = months.reduce(
    (best, m, i) => (m.revenue_won > months[best].revenue_won ? i : best),
    0,
  )

  return (
    <section className="tile tile-dark revenue-tile" aria-labelledby="revenue-title">
      <header className="tile-header">
        <div>
          <h2 id="revenue-title">Revenue won</h2>
          <div className="tile-subtitle">Last 12 months, by close date</div>
        </div>
      </header>

      {nothingClosed ? (
        <EmptyState
          title="No deals closed yet"
          text="Revenue won and the win rate show here once deals are marked Won or Lost."
        />
      ) : (
        <>
          <div className="headline-figures">
            <div>
              <div className="figure-label">Revenue won</div>
              <div className="figure-value num" data-testid="revenue-won">
                {formatMoney(revenue.won_value)}
              </div>
              <div className={hasPrevious ? 'figure-change num' : 'figure-change muted-light num'}>
                {hasPrevious
                  ? `${formatChange(revenue.won_value, previous.won_value) ?? 'New'} vs prior 12 months`
                  : 'No earlier data to compare'}
              </div>
            </div>
            <div>
              <div className="figure-label">Deals won</div>
              <div className="figure-value num" data-testid="deals-won">
                {revenue.won_count}
              </div>
              <div className={hasPrevious ? 'figure-change num' : 'figure-change muted-light num'}>
                {hasPrevious
                  ? `${revenue.won_count - previous.won_count >= 0 ? '+' : ''}${revenue.won_count - previous.won_count} vs prior 12 months`
                  : 'No earlier data to compare'}
              </div>
            </div>
            <div>
              <div className="figure-label">Win rate</div>
              <div className="figure-value num" data-testid="win-rate">
                {formatPercent(revenue.win_rate)}
              </div>
              <div className="figure-change muted-light num">
                {revenue.won_count} won, {revenue.lost_count} lost
              </div>
            </div>
          </div>

          <div className="revenue-chart" aria-hidden="true">
            <ResponsiveContainer
              width="100%"
              height={230}
              initialDimension={{ width: 760, height: 230 }}
            >
              <AreaChart data={months} margin={{ top: 22, right: 12, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--sea-green)" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="var(--sea-green)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--hero-grid)" />
                <XAxis
                  dataKey="month"
                  tickFormatter={monthShort}
                  tick={AXIS}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatMoneyShort}
                  tick={AXIS}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  cursor={{ stroke: 'var(--hero-cursor)' }}
                  content={({ active, payload }) =>
                    active && payload?.length ? (
                      <ChartTooltipBox
                        title={monthLong(String(payload[0].payload.month))}
                        rows={[
                          { label: 'Revenue won', value: formatMoney(Number(payload[0].value)) },
                        ]}
                      />
                    ) : null
                  }
                />
                <Area
                  type="monotone"
                  dataKey="revenue_won"
                  stroke="var(--sea-green)"
                  strokeWidth={2}
                  fill="url(#revenue-fill)"
                  dot={false}
                  activeDot={{
                    r: 5,
                    stroke: 'var(--hero)',
                    strokeWidth: 2,
                    fill: 'var(--sea-green)',
                  }}
                  isAnimationActive={false}
                  label={({
                    x,
                    y,
                    index,
                  }: {
                    x?: number | string
                    y?: number | string
                    index?: number
                  }) =>
                    index === peak && months[peak].revenue_won > 0 ? (
                      <text
                        x={x}
                        y={Number(y) - 10}
                        textAnchor="middle"
                        fill="var(--on-fill)"
                        fontSize={12}
                        fontWeight={600}
                        fontFamily="var(--font-mono)"
                      >
                        {formatMoneyShort(months[peak].revenue_won)}
                      </text>
                    ) : (
                      <g />
                    )
                  }
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <table className="visually-hidden">
            <caption>Revenue won by month</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Revenue won</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <th scope="row">{monthLong(m.month)}</th>
                  <td>{formatMoney(m.revenue_won)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  )
}

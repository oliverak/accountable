import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Dashboard } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { monthLong, monthShort, plural } from '../../lib/format'
import { ChartTooltipBox } from './ChartTooltip'

const AXIS = { fill: 'var(--chart-axis)', fontSize: 11, fontFamily: 'var(--font-mono)' }
const WON = 'var(--sea-green)'
const LOST = 'var(--raspberry)'

/** D3: deals won and lost per month, side by side. */
export function DealsClosedTile({ months }: { months: Dashboard['months'] }) {
  const total = months.reduce((sum, m) => sum + m.deals_won + m.deals_lost, 0)
  return (
    <section className="tile" aria-labelledby="closed-title" style={{ gridColumn: 'span 5' }}>
      <header className="tile-header">
        <div>
          <h2 id="closed-title">Deals closed</h2>
          <div className="tile-subtitle">By month</div>
        </div>
        {total > 0 ? (
          <div className="chart-legend">
            <span>
              <i style={{ background: WON }} aria-hidden="true" />
              Won
            </span>
            <span>
              <i style={{ background: LOST }} aria-hidden="true" />
              Lost
            </span>
          </div>
        ) : null}
      </header>
      {total === 0 ? (
        <EmptyState
          compact
          title="No deals closed yet"
          text="Won and lost deals show here by month."
        />
      ) : (
        <>
          <div className="closed-chart" aria-hidden="true">
            <ResponsiveContainer
              width="100%"
              height={210}
              initialDimension={{ width: 460, height: 210 }}
            >
              <BarChart
                data={months}
                margin={{ top: 6, right: 4, bottom: 0, left: -18 }}
                barGap={2}
                barCategoryGap="22%"
              >
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="month"
                  tickFormatter={(m: string) => monthShort(m)[0]}
                  tick={AXIS}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                />
                <YAxis
                  allowDecimals={false}
                  domain={[0, (max: number) => Math.max(max, 2)]}
                  tick={AXIS}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--chart-hover)' }}
                  content={({ active, payload }) =>
                    active && payload?.length ? (
                      <ChartTooltipBox
                        title={monthLong(String(payload[0].payload.month))}
                        rows={[
                          {
                            label: 'Won',
                            value: plural(Number(payload[0].payload.deals_won), 'deal'),
                            color: WON,
                          },
                          {
                            label: 'Lost',
                            value: plural(Number(payload[0].payload.deals_lost), 'deal'),
                            color: LOST,
                          },
                        ]}
                      />
                    ) : null
                  }
                />
                <Bar
                  dataKey="deals_won"
                  name="Won"
                  fill={WON}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="deals_lost"
                  name="Lost"
                  fill={LOST}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <table className="visually-hidden">
            <caption>Deals won and lost by month</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Won</th>
                <th scope="col">Lost</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <th scope="row">{monthLong(m.month)}</th>
                  <td>{m.deals_won}</td>
                  <td>{m.deals_lost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  )
}

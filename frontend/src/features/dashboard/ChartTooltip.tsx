import type { ReactNode } from 'react'

type Row = { label: string; value: ReactNode; color?: string }

/** Tooltip body shared by the dashboard charts: a heading (the month) and one row per series. */
export function ChartTooltipBox({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{title}</div>
      {rows.map((row) => (
        <div key={row.label} className="chart-tooltip-row">
          <span>
            {row.color ? <i style={{ background: row.color }} aria-hidden="true" /> : null}
            {row.label}
          </span>
          <b>{row.value}</b>
        </div>
      ))}
    </div>
  )
}

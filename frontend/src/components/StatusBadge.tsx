import type { ContactStatus } from '../api/types'
import { STATUS_COLORS, STATUS_LABELS } from '../lib/deals'

export function StatusBadge({ status }: { status: ContactStatus }) {
  return (
    <span className="badge" data-status={status}>
      <span className="dot" style={{ background: STATUS_COLORS[status] }} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  )
}

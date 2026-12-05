import type { Stage } from '../api/types'
import { STAGE_COLORS, STAGE_LABELS } from '../lib/deals'

export function StageBadge({ stage }: { stage: Stage }) {
  return (
    <span className="badge" data-stage={stage}>
      <span className="dot" style={{ background: STAGE_COLORS[stage] }} aria-hidden="true" />
      {STAGE_LABELS[stage]}
    </span>
  )
}

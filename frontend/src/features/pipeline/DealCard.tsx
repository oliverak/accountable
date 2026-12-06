import type { CSSProperties, HTMLAttributes, Ref } from 'react'
import type { Deal } from '../../api/types'
import { Initials } from '../../components/Initials'
import { Money } from '../../components/Money'
import { ProbabilityRing } from '../../components/ProbabilityRing'
import { isClosed } from '../../lib/deals'
import { formatShortDate } from '../../lib/format'

type Props = {
  deal: Deal
  lifted?: boolean
  cardRef?: Ref<HTMLDivElement>
  style?: CSSProperties
} & HTMLAttributes<HTMLDivElement>

/** P2: open-stage cards show the full picture; closed-stage cards are compact. */
export function DealCard({ deal, lifted = false, cardRef, style, className = '', ...rest }: Props) {
  const closed = isClosed(deal.stage)
  const classes = [
    'deal-card',
    closed ? 'closed' : '',
    deal.is_late ? 'late' : '',
    lifted ? 'lifted' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if (closed) {
    return (
      <div ref={cardRef} className={classes} style={style} data-deal-id={deal.id} {...rest}>
        <div className="deal-name">{deal.name}</div>
        <div className="deal-org">{deal.organization_name ?? 'No organization'}</div>
        <div className="deal-meta">
          <Money value={deal.value} />
          <span className="num">{formatShortDate(deal.close_date)}</span>
        </div>
      </div>
    )
  }

  return (
    <div ref={cardRef} className={classes} style={style} data-deal-id={deal.id} {...rest}>
      <div className="deal-text">
        <div className="deal-name">{deal.name}</div>
        <div className={deal.organization_name ? 'deal-org' : 'deal-org no-org'}>
          {deal.organization_name ?? 'No organization'}
        </div>
      </div>
      <ProbabilityRing probability={deal.probability} />
      <div className="deal-meta">
        <b>
          <Money value={deal.value} />
        </b>
        <span className="deal-meta-end">
          {deal.close_date ? (
            deal.is_late ? (
              <span className="chip-late" title="Past its close date">
                {formatShortDate(deal.close_date)}
              </span>
            ) : (
              <span className="num">{formatShortDate(deal.close_date)}</span>
            )
          ) : null}
          {deal.main_contact_name ? <Initials name={deal.main_contact_name} /> : null}
        </span>
      </div>
    </div>
  )
}

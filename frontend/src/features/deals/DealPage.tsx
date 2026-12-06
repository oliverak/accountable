import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useDeal } from '../../api/hooks'
import { DeleteRecordDialog } from '../../components/DeleteRecordDialog'
import { Money } from '../../components/Money'
import { ProbabilityRing } from '../../components/ProbabilityRing'
import { LoadError, Loading } from '../../components/QueryState'
import { StageBadge } from '../../components/StageBadge'
import { Timeline } from '../../components/Timeline'
import { isClosed } from '../../lib/deals'
import { formatDate } from '../../lib/format'
import { DealDialog } from './DealDialog'

/** R3: details, links, reason when closed, a Late badge when late, and the timeline. */
export function DealPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const query = useDeal(id)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (query.isPending) return <Loading />
  if (query.isError) {
    return (
      <LoadError
        error={query.error}
        onRetry={() => query.refetch()}
        notFound={{ what: 'deal', backTo: '/deals', backLabel: 'Back to deals' }}
      />
    )
  }
  const deal = query.data
  const none = <span className="muted">None</span>

  return (
    <>
      <header className="record-header">
        <div>
          <div className="crumb">
            <Link to="/deals">Deals</Link>
          </div>
          <div className="title">
            <h1>{deal.name}</h1>
            <StageBadge stage={deal.stage} />
            {deal.is_late ? <span className="chip-late">Late</span> : null}
          </div>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setDeleting(true)}>
            Delete
          </button>
        </div>
      </header>

      <div className="record-grid">
        <div className="record-side">
          <section className="tile">
            <header className="tile-header">
              <h2>Details</h2>
              <ProbabilityRing probability={deal.probability} />
            </header>
            <dl className="details">
              <div>
                <dt>Value</dt>
                <dd>
                  <Money value={deal.value} />
                </dd>
              </div>
              <div>
                <dt>Expected revenue</dt>
                <dd>
                  <Money value={deal.expected_revenue} />
                  <span className="muted num"> at {deal.probability}%</span>
                </dd>
              </div>
              <div>
                <dt>Close date</dt>
                <dd className="num">{deal.close_date ? formatDate(deal.close_date) : none}</dd>
              </div>
              <div>
                <dt>Organization</dt>
                <dd>
                  {deal.organization_id !== null ? (
                    <Link to={`/organizations/${deal.organization_id}`}>
                      {deal.organization_name}
                    </Link>
                  ) : (
                    <span className="no-org">No organization</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Main contact</dt>
                <dd>
                  {deal.main_contact_id !== null ? (
                    <Link to={`/contacts/${deal.main_contact_id}`}>{deal.main_contact_name}</Link>
                  ) : (
                    none
                  )}
                </dd>
              </div>
              {isClosed(deal.stage) ? (
                <div>
                  <dt>{deal.stage === 'won' ? 'Reason won' : 'Reason lost'}</dt>
                  <dd>{deal.closed_reason ?? none}</dd>
                </div>
              ) : null}
            </dl>
          </section>
        </div>
        <div className="record-main">
          <Timeline activities={deal.timeline} subject={{ deal_id: deal.id }} />
        </div>
      </div>

      <DealDialog open={editing} onOpenChange={setEditing} deal={deal} />
      <DeleteRecordDialog
        kind="deal"
        record={deleting ? deal : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate('/deals')}
      />
    </>
  )
}

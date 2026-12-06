import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useContact } from '../../api/hooks'
import { DeleteRecordDialog } from '../../components/DeleteRecordDialog'
import { EmptyState } from '../../components/EmptyState'
import { Money } from '../../components/Money'
import { LoadError, Loading } from '../../components/QueryState'
import { StageBadge } from '../../components/StageBadge'
import { StatusBadge } from '../../components/StatusBadge'
import { Timeline } from '../../components/Timeline'
import { DealDialog } from '../deals/DealDialog'
import { ContactDialog } from './ContactDialog'

/** R2: details, status, organization, deals where they are the main contact, and their timeline. */
export function ContactPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const query = useContact(id)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [addingDeal, setAddingDeal] = useState(false)

  if (query.isPending) return <Loading />
  if (query.isError) {
    return (
      <LoadError
        error={query.error}
        onRetry={() => query.refetch()}
        notFound={{ what: 'contact', backTo: '/contacts', backLabel: 'Back to contacts' }}
      />
    )
  }
  const contact = query.data
  const none = <span className="muted">None</span>

  return (
    <>
      <header className="record-header">
        <div>
          <div className="crumb">
            <Link to="/contacts">Contacts</Link>
          </div>
          <div className="title">
            <h1>{contact.name}</h1>
            <StatusBadge status={contact.status} />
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
            </header>
            <dl className="details">
              <div>
                <dt>Organization</dt>
                <dd>
                  {contact.organization ? (
                    <Link to={`/organizations/${contact.organization.id}`}>
                      {contact.organization.name}
                    </Link>
                  ) : (
                    <span className="no-org">No organization</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Job title</dt>
                <dd>{contact.job_title ?? none}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>
                  {contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : none}
                </dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd className="num">{contact.phone ?? none}</dd>
              </div>
            </dl>
          </section>

          <section className="tile">
            <header className="tile-header">
              <h2>Deals</h2>
              {contact.organization_id !== null ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => setAddingDeal(true)}
                >
                  Add deal
                </button>
              ) : null}
            </header>
            {contact.deals.length === 0 ? (
              <EmptyState
                compact
                title="No deals yet"
                text="Deals where they are the main contact show here."
              />
            ) : (
              <ul className="link-list" aria-label="Deals">
                {contact.deals.map((d) => (
                  <li key={d.id}>
                    <div>
                      <Link className="primary" to={`/deals/${d.id}`}>
                        {d.name}
                      </Link>
                      <div className="secondary">
                        <Money value={d.value} />
                      </div>
                    </div>
                    <StageBadge stage={d.stage} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="record-main">
          <Timeline activities={contact.timeline} subject={{ contact_id: contact.id }} showDeals />
        </div>
      </div>

      <ContactDialog open={editing} onOpenChange={setEditing} contact={contact} />
      <DealDialog
        open={addingDeal}
        onOpenChange={setAddingDeal}
        initial={{
          organization_id: String(contact.organization_id ?? ''),
          main_contact_id: String(contact.id),
        }}
      />
      <DeleteRecordDialog
        kind="contact"
        record={deleting ? contact : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate('/contacts')}
      />
    </>
  )
}

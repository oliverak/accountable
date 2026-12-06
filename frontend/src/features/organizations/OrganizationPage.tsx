import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useOrganization } from '../../api/hooks'
import { DeleteRecordDialog } from '../../components/DeleteRecordDialog'
import { EmptyState } from '../../components/EmptyState'
import { Money } from '../../components/Money'
import { LoadError, Loading } from '../../components/QueryState'
import { StageBadge } from '../../components/StageBadge'
import { StatusBadge } from '../../components/StatusBadge'
import { ContactDialog } from '../contacts/ContactDialog'
import { DealDialog } from '../deals/DealDialog'
import { OrganizationDialog } from './OrganizationDialog'
import { websiteLabel } from '../../lib/format'

/** R1: details, edit and delete, its contacts and deals with add buttons that pre-fill it. */
export function OrganizationPage() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const query = useOrganization(id)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [addingContact, setAddingContact] = useState(false)
  const [addingDeal, setAddingDeal] = useState(false)

  if (query.isPending) return <Loading />
  if (query.isError) {
    return (
      <LoadError
        error={query.error}
        onRetry={() => query.refetch()}
        notFound={{
          what: 'organization',
          backTo: '/organizations',
          backLabel: 'Back to organizations',
        }}
      />
    )
  }
  const org = query.data

  return (
    <>
      <header className="record-header">
        <div>
          <div className="crumb">
            <Link to="/organizations">Organizations</Link>
          </div>
          <div className="title">
            <h1>{org.name}</h1>
            {org.industry ? <span className="badge">{org.industry}</span> : null}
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
                <dt>Website</dt>
                <dd>
                  {org.website ? (
                    <a href={org.website} target="_blank" rel="noreferrer">
                      {websiteLabel(org.website)}
                    </a>
                  ) : (
                    <span className="muted">None</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Industry</dt>
                <dd>{org.industry ?? <span className="muted">None</span>}</dd>
              </div>
              <div>
                <dt>Open value</dt>
                <dd>
                  <Money value={org.open_value} />
                  <span className="muted"> in {org.open_deal_count} open deals</span>
                </dd>
              </div>
              <div>
                <dt>Notes</dt>
                <dd style={{ whiteSpace: 'pre-wrap' }}>
                  {org.notes ?? <span className="muted">None</span>}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <div className="record-main">
          <section className="tile">
            <header className="tile-header">
              <h2>Contacts</h2>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => setAddingContact(true)}
              >
                Add contact
              </button>
            </header>
            {org.contacts.length === 0 ? (
              <EmptyState
                compact
                title="No contacts yet"
                text="Add the people you deal with here."
              />
            ) : (
              <ul className="link-list" aria-label="Contacts">
                {org.contacts.map((c) => (
                  <li key={c.id}>
                    <div>
                      <Link className="primary" to={`/contacts/${c.id}`}>
                        {c.name}
                      </Link>
                      <div className="secondary">{c.job_title ?? c.email ?? ''}</div>
                    </div>
                    <StatusBadge status={c.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="tile">
            <header className="tile-header">
              <h2>Deals</h2>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => setAddingDeal(true)}
              >
                Add deal
              </button>
            </header>
            {org.deals.length === 0 ? (
              <EmptyState
                compact
                title="No deals yet"
                text="Add a deal to track what you might sell here."
              />
            ) : (
              <ul className="link-list" aria-label="Deals">
                {org.deals.map((d) => (
                  <li key={d.id}>
                    <div>
                      <Link className="primary" to={`/deals/${d.id}`}>
                        {d.name}
                      </Link>
                      <div className="secondary">{d.main_contact_name ?? 'No main contact'}</div>
                    </div>
                    <div className="end">
                      <Money value={d.value} />
                      <StageBadge stage={d.stage} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <OrganizationDialog open={editing} onOpenChange={setEditing} organization={org} />
      <ContactDialog
        open={addingContact}
        onOpenChange={setAddingContact}
        initial={{ organization_id: String(org.id) }}
      />
      <DealDialog
        open={addingDeal}
        onOpenChange={setAddingDeal}
        initial={{ organization_id: String(org.id) }}
      />
      <DeleteRecordDialog
        kind="organization"
        record={deleting ? org : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate('/organizations')}
      />
    </>
  )
}

import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useContacts } from '../../api/hooks'
import type { Contact, ContactStatus } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { DeleteRecordDialog } from '../../components/DeleteRecordDialog'
import { PageHeader } from '../../components/layout/PageHeader'
import { LoadError, Loading } from '../../components/QueryState'
import { StatusBadge } from '../../components/StatusBadge'
import { STATUS_LABELS } from '../../lib/deals'
import { plural } from '../../lib/format'
import { ContactDialog } from './ContactDialog'

const columns: Column<Contact>[] = [
  { id: 'name', header: 'Name', value: (c) => c.name },
  {
    id: 'status',
    header: 'Status',
    value: (c) => STATUS_LABELS[c.status],
    cell: (c) => <StatusBadge status={c.status} />,
  },
  {
    id: 'organization',
    header: 'Organization',
    value: (c) => c.organization_name,
    cell: (c) =>
      c.organization_id !== null ? (
        <Link to={`/organizations/${c.organization_id}`}>{c.organization_name}</Link>
      ) : null,
  },
  { id: 'job_title', header: 'Job title', value: (c) => c.job_title },
  {
    id: 'email',
    header: 'Email',
    value: (c) => c.email,
    cell: (c) => (c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : null),
  },
  {
    id: 'phone',
    header: 'Phone',
    value: (c) => c.phone,
    cell: (c) => <span className="num">{c.phone}</span>,
  },
]

type Filter = ContactStatus | 'all'

export function ContactsPage() {
  const query = useContacts()
  const [status, setStatus] = useState<Filter>('all')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Contact | null>(null)
  const [deleting, setDeleting] = useState<Contact | null>(null)

  const rows = useMemo(
    () => (query.data ?? []).filter((c) => status === 'all' || c.status === status),
    [query.data, status],
  )
  const filtered = status !== 'all'

  return (
    <>
      <PageHeader
        title="Contacts"
        note={query.data ? plural(query.data.length, 'contact') : undefined}
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(c) => c.id}
          rowName={(c) => c.name}
          rowHref={(c) => `/contacts/${c.id}`}
          onEdit={setEditing}
          onDelete={setDeleting}
          searchLabel="Search contacts"
          toolbar={
            <select
              className="select-filter"
              aria-label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as Filter)}
            >
              <option value="all">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          }
          actions={
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              Add contact
            </button>
          }
          empty={
            filtered && query.data.length > 0
              ? {
                  title: `No ${STATUS_LABELS[status as ContactStatus].toLowerCase()} contacts`,
                  text: 'Choose another status to see more.',
                }
              : {
                  title: 'No contacts yet',
                  text: 'Add the people you talk to.',
                  actionLabel: 'Add contact',
                  onAction: () => setAdding(true),
                }
          }
        />
      )}
      <ContactDialog open={adding} onOpenChange={setAdding} />
      <ContactDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        contact={editing}
      />
      <DeleteRecordDialog kind="contact" record={deleting} onClose={() => setDeleting(null)} />
    </>
  )
}

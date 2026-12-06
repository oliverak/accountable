import { useState } from 'react'
import { useOrganizations } from '../../api/hooks'
import type { Organization } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { DeleteRecordDialog } from '../../components/DeleteRecordDialog'
import { PageHeader } from '../../components/layout/PageHeader'
import { Money } from '../../components/Money'
import { LoadError, Loading } from '../../components/QueryState'
import { plural, websiteLabel } from '../../lib/format'
import { OrganizationDialog } from './OrganizationDialog'

const columns: Column<Organization>[] = [
  { id: 'name', header: 'Name', value: (o) => o.name },
  { id: 'industry', header: 'Industry', value: (o) => o.industry },
  {
    id: 'website',
    header: 'Website',
    value: (o) => o.website,
    cell: (o) =>
      o.website ? (
        <a href={o.website} target="_blank" rel="noreferrer">
          {websiteLabel(o.website)}
        </a>
      ) : null,
  },
  {
    id: 'contacts',
    header: 'Contacts',
    value: (o) => o.contact_count,
    align: 'right',
    cell: (o) => <span className="num">{o.contact_count}</span>,
  },
  {
    id: 'open_deals',
    header: 'Open deals',
    value: (o) => o.open_deal_count,
    align: 'right',
    cell: (o) => <span className="num">{o.open_deal_count}</span>,
  },
  {
    id: 'open_value',
    header: 'Open value',
    value: (o) => o.open_value,
    align: 'right',
    cell: (o) => <Money value={o.open_value} />,
    searchable: false,
  },
]

export function OrganizationsPage() {
  const query = useOrganizations()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Organization | null>(null)
  const [deleting, setDeleting] = useState<Organization | null>(null)

  return (
    <>
      <PageHeader
        title="Organizations"
        note={query.data ? plural(query.data.length, 'organization') : undefined}
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <DataTable
          rows={query.data}
          columns={columns}
          rowKey={(o) => o.id}
          rowName={(o) => o.name}
          rowHref={(o) => `/organizations/${o.id}`}
          onEdit={setEditing}
          onDelete={setDeleting}
          searchLabel="Search organizations"
          actions={
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              Add organization
            </button>
          }
          empty={{
            title: 'No organizations yet',
            text: 'Add the companies you sell to.',
            actionLabel: 'Add organization',
            onAction: () => setAdding(true),
          }}
        />
      )}
      <OrganizationDialog open={adding} onOpenChange={setAdding} />
      <OrganizationDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        organization={editing}
      />
      <DeleteRecordDialog kind="organization" record={deleting} onClose={() => setDeleting(null)} />
    </>
  )
}

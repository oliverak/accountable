import { useState } from 'react'
import { Link } from 'react-router'
import { useDeals } from '../../api/hooks'
import type { Deal } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { DeleteRecordDialog } from '../../components/DeleteRecordDialog'
import { PageHeader } from '../../components/layout/PageHeader'
import { Money } from '../../components/Money'
import { LoadError, Loading } from '../../components/QueryState'
import { StageBadge } from '../../components/StageBadge'
import { STAGES, STAGE_LABELS, isOpen } from '../../lib/deals'
import { formatDate, formatMoneyShort } from '../../lib/format'
import { DealDialog } from './DealDialog'

const columns: Column<Deal>[] = [
  { id: 'name', header: 'Name', value: (d) => d.name },
  {
    id: 'organization',
    header: 'Organization',
    value: (d) => d.organization_name,
    cell: (d) =>
      d.organization_id !== null ? (
        <Link to={`/organizations/${d.organization_id}`}>{d.organization_name}</Link>
      ) : (
        <span className="no-org">No organization</span>
      ),
  },
  {
    id: 'contact',
    header: 'Main contact',
    value: (d) => d.main_contact_name,
    cell: (d) =>
      d.main_contact_id !== null ? (
        <Link to={`/contacts/${d.main_contact_id}`}>{d.main_contact_name}</Link>
      ) : null,
  },
  {
    id: 'stage',
    header: 'Stage',
    value: (d) => STAGE_LABELS[d.stage],
    // Sorting by stage follows the pipeline order rather than the alphabet.
    sortValue: (d) => STAGES.indexOf(d.stage),
    cell: (d) => <StageBadge stage={d.stage} />,
  },
  {
    id: 'value',
    header: 'Value',
    value: (d) => d.value,
    align: 'right',
    cell: (d) => <Money value={d.value} />,
  },
  {
    id: 'probability',
    header: 'Probability',
    value: (d) => d.probability,
    align: 'right',
    cell: (d) => <span className="num">{d.probability}%</span>,
    searchable: false,
  },
  {
    id: 'expected',
    header: 'Expected revenue',
    value: (d) => d.expected_revenue,
    align: 'right',
    // Expected revenue counts open deals only (C6).
    cell: (d) =>
      isOpen(d.stage) ? <Money value={d.expected_revenue} /> : <span className="muted">-</span>,
    searchable: false,
  },
  {
    id: 'close_date',
    header: 'Close date',
    value: (d) => d.close_date,
    cell: (d) => (
      <span className="close-date">
        <span className="num">{formatDate(d.close_date)}</span>
        {d.is_late ? <span className="chip-late">Late</span> : null}
      </span>
    ),
  },
]

export function DealsPage() {
  const query = useDeals()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Deal | null>(null)
  const [deleting, setDeleting] = useState<Deal | null>(null)
  const open = (query.data ?? []).filter((d) => isOpen(d.stage))
  const openValue = open.reduce((sum, d) => sum + d.value, 0)

  return (
    <>
      <PageHeader
        title="Deals"
        note={
          query.data ? `${open.length} open, ${formatMoneyShort(openValue)} in play` : undefined
        }
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <DataTable
          rows={query.data}
          columns={columns}
          rowKey={(d) => d.id}
          rowName={(d) => d.name}
          rowHref={(d) => `/deals/${d.id}`}
          onEdit={setEditing}
          onDelete={setDeleting}
          searchLabel="Search deals"
          actions={
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              Add deal
            </button>
          }
          empty={{
            title: 'No deals yet',
            text: 'Add a deal to start your pipeline.',
            actionLabel: 'Add deal',
            onAction: () => setAdding(true),
          }}
        />
      )}
      <DealDialog open={adding} onOpenChange={setAdding} />
      <DealDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        deal={editing}
      />
      <DeleteRecordDialog kind="deal" record={deleting} onClose={() => setDeleting(null)} />
    </>
  )
}

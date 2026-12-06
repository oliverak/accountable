import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import type { ColumnDef, RowData, SortingState } from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown, Pencil, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { EmptyState } from './EmptyState'

/** T1: case-insensitive "contains" across every searchable column. */
function textContains(
  row: { getValue: (id: string) => unknown },
  columnId: string,
  filterValue: string,
): boolean {
  const value = row.getValue(columnId)
  if (value === undefined || value === null) return false
  return String(value).toLowerCase().includes(String(filterValue).trim().toLowerCase())
}

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { textContains },
  sortFns: { text: sortFn_text, basic: sortFn_basic },
})
type Features = typeof features

export interface Column<T> {
  id: string
  header: string
  /** Raw value used for search, and for sort unless `sortValue` is given. */
  value: (row: T) => string | number | null
  sortValue?: (row: T) => number
  /** How the cell looks; defaults to the value. */
  cell?: (row: T) => ReactNode
  align?: 'right'
  searchable?: boolean
}

type Empty = { title: string; text?: string; actionLabel?: string; onAction?: () => void }

type Props<T> = {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => number | string
  /** Name of the record, for labels such as "Edit Acme". */
  rowName: (row: T) => string
  rowHref?: (row: T) => string
  onEdit?: (row: T, trigger: HTMLElement) => void
  onDelete?: (row: T, trigger: HTMLElement) => void
  searchLabel: string
  toolbar?: ReactNode
  actions?: ReactNode
  empty: Empty
}

export function DataTable<T extends RowData>({
  rows,
  columns,
  rowKey,
  rowName,
  rowHref,
  onEdit,
  onDelete,
  searchLabel,
  toolbar,
  actions,
  empty,
}: Props<T>) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])

  const searchable = useMemo(
    () => new Set(columns.filter((c) => c.searchable !== false).map((c) => c.id)),
    [columns],
  )
  const firstRow = rows[0]
  const columnDefs = useMemo<ColumnDef<Features, T>[]>(
    () =>
      columns.map((column) => ({
        id: column.id,
        header: column.header,
        accessorFn: (row: T) => column.value(row) ?? undefined,
        sortUndefined: 'last' as const,
        // Numeric columns compare as numbers, everything else as case-insensitive text.
        sortFn: column.sortValue
          ? (a: { original: T }, b: { original: T }) =>
              column.sortValue!(a.original) - column.sortValue!(b.original)
          : firstRow !== undefined && typeof column.value(firstRow) === 'number'
            ? 'basic'
            : 'text',
      })),
    [columns, firstRow],
  )

  const table = useTable({
    features,
    columns: columnDefs,
    data: rows,
    state: { sorting, globalFilter: search },
    onSortingChange: setSorting,
    onGlobalFilterChange: (updater) =>
      setSearch((old) => String((typeof updater === 'function' ? updater(old) : updater) ?? '')),
    globalFilterFn: 'textContains',
    getColumnCanGlobalFilter: (column) => searchable.has(column.id),
    sortDescFirst: false,
    enableSortingRemoval: true,
    enableMultiSort: false,
  })

  const byId = useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns])
  const visibleRows = table.getRowModel().rows
  const hasActions = Boolean(onEdit || onDelete)

  const openRow = (event: MouseEvent, row: T) => {
    if (!rowHref) return
    const target = event.target as HTMLElement
    if (target.closest('a, button, input, select, textarea')) return
    navigate(rowHref(row))
  }

  return (
    <div className="data-table-wrap">
      <div className="page-tools">
        <div className="toolbar">
          <label className="search">
            <Search size={16} aria-hidden="true" />
            <span className="visually-hidden">{searchLabel}</span>
            <input
              type="search"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={searchLabel}
            />
          </label>
          {toolbar}
        </div>
        {actions ? <div className="page-actions">{actions}</div> : null}
      </div>

      <div className="table-panel">
        {rows.length === 0 ? (
          <EmptyState
            title={empty.title}
            text={empty.text}
            action={
              empty.actionLabel && empty.onAction ? (
                <button type="button" className="btn btn-primary" onClick={empty.onAction}>
                  {empty.actionLabel}
                </button>
              ) : undefined
            }
          />
        ) : visibleRows.length === 0 ? (
          <EmptyState
            title="No matches"
            text={`Nothing matches "${search.trim()}". Try another search.`}
          />
        ) : (
          <table className="data-table">
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => {
                    const column = byId.get(header.column.id)!
                    const sorted = header.column.getIsSorted()
                    const label =
                      sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined
                    return (
                      <th
                        key={header.id}
                        className={column.align === 'right' ? 'align-right' : undefined}
                        aria-sort={label ?? 'none'}
                      >
                        <button
                          type="button"
                          className="sort-button"
                          data-sorted={sorted ? 'true' : 'false'}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {column.header}
                          {sorted === 'asc' ? (
                            <ArrowUp size={13} aria-hidden="true" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown size={13} aria-hidden="true" />
                          ) : (
                            <ChevronsUpDown size={13} aria-hidden="true" opacity={0.4} />
                          )}
                        </button>
                      </th>
                    )
                  })}
                  {hasActions ? (
                    <th>
                      <span className="visually-hidden">Actions</span>
                    </th>
                  ) : null}
                </tr>
              ))}
            </thead>
            <tbody>
              {visibleRows.map((row) => {
                const record = row.original
                const name = rowName(record)
                return (
                  <tr key={rowKey(record)} onClick={(e) => openRow(e, record)}>
                    {columns.map((column, index) => {
                      const content = column.cell ? column.cell(record) : column.value(record)
                      return (
                        <td
                          key={column.id}
                          className={
                            [
                              column.align === 'right' ? 'align-right' : '',
                              index === 0 ? 'cell-name' : '',
                            ]
                              .join(' ')
                              .trim() || undefined
                          }
                        >
                          {index === 0 && rowHref ? (
                            <Link to={rowHref(record)}>{content}</Link>
                          ) : (
                            content
                          )}
                        </td>
                      )
                    })}
                    {hasActions ? (
                      <td className="align-right">
                        <div className="row-actions">
                          {onEdit ? (
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label={`Edit ${name}`}
                              onClick={(e) => onEdit(record, e.currentTarget)}
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                          ) : null}
                          {onDelete ? (
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label={`Delete ${name}`}
                              onClick={(e) => onDelete(record, e.currentTarget)}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

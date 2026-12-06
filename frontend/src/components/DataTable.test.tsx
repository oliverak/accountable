import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../test/render'
import { DataTable } from './DataTable'
import type { Column } from './DataTable'

type Row = { id: number; name: string; industry: string | null; value: number }

const rows: Row[] = [
  { id: 1, name: 'Northwind', industry: 'Software', value: 300 },
  { id: 2, name: 'acme', industry: 'Retail', value: 1000 },
  { id: 3, name: 'Bluebell', industry: null, value: 20 },
]

const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', value: (r) => r.name },
  { id: 'industry', header: 'Industry', value: (r) => r.industry },
  { id: 'value', header: 'Value', value: (r) => r.value, align: 'right' },
]

function setup(data: Row[] = rows, onAdd = vi.fn()) {
  renderWithProviders(
    <DataTable
      rows={data}
      columns={columns}
      rowKey={(r) => r.id}
      rowName={(r) => r.name}
      rowHref={(r) => `/organizations/${r.id}`}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      searchLabel="Search organizations"
      empty={{
        title: 'No organizations yet',
        text: 'Add your first one.',
        actionLabel: 'Add organization',
        onAction: onAdd,
      }}
    />,
  )
  return { onAdd, user: userEvent.setup() }
}

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)

describe('DataTable', () => {
  it('filters rows as you type, ignoring case, across text and number columns', async () => {
    const { user } = setup()
    const search = screen.getByRole('searchbox', { name: 'Search organizations' })
    await user.type(search, 'NORTH')
    expect(names()).toEqual(['Northwind'])
    await user.clear(search)
    await user.type(search, 'retail')
    expect(names()).toEqual(['acme'])
    await user.clear(search)
    await user.type(search, '1000')
    expect(names()).toEqual(['acme'])
  })

  it('cycles sort ascending, descending, then none', async () => {
    const { user } = setup()
    const header = screen.getByRole('button', { name: /Name/ })
    expect(names()).toEqual(['Northwind', 'acme', 'Bluebell'])
    await user.click(header)
    expect(names()).toEqual(['acme', 'Bluebell', 'Northwind'])
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    await user.click(header)
    expect(names()).toEqual(['Northwind', 'Bluebell', 'acme'])
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
    await user.click(header)
    expect(names()).toEqual(['Northwind', 'acme', 'Bluebell'])
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'none')
  })

  it('sorts numbers as numbers and puts blanks last', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: /Value/ }))
    expect(names()).toEqual(['Bluebell', 'Northwind', 'acme'])
    await user.click(screen.getByRole('button', { name: /Industry/ }))
    expect(names()).toEqual(['acme', 'Northwind', 'Bluebell'])
  })

  it('shows an empty state with an add button when there are no rows', async () => {
    const { user, onAdd } = setup([])
    expect(screen.getByText('No organizations yet')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add organization' }))
    expect(onAdd).toHaveBeenCalledOnce()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows a no-match state when the search finds nothing', async () => {
    const { user } = setup()
    await user.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('No matches')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add organization' })).not.toBeInTheDocument()
  })

  it('names each row action for keyboard and screen reader users', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Edit acme' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete acme' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'acme' })).toHaveAttribute('href', '/organizations/2')
  })
})

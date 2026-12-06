import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { renderWithProviders } from '../test/render'
import { impactMessage } from '../lib/impact'
import { ConfirmDelete } from './ConfirmDelete'

const none = { name: 'X', contacts: 0, deals: 0, activities: 0 }

describe('impactMessage', () => {
  it('describes an organization delete with counts', () => {
    expect(impactMessage('organization', { ...none, contacts: 3, deals: 2, activities: 5 })).toBe(
      '3 contacts and 2 deals will no longer be linked to an organization. 5 activities will be kept.',
    )
    expect(impactMessage('organization', { ...none, deals: 1 })).toBe(
      '1 deal will no longer be linked to an organization.',
    )
  })

  it('describes contact and deal deletes', () => {
    expect(impactMessage('contact', { ...none, deals: 2, activities: 1 })).toBe(
      '2 deals will no longer have a main contact. 1 activity will be kept.',
    )
    expect(impactMessage('deal', { ...none, activities: 4 })).toBe('4 activities will be kept.')
    expect(impactMessage('deal', none)).toBe('No other records are affected.')
  })
})

describe('ConfirmDelete', () => {
  function setup(onConfirm = vi.fn().mockResolvedValue(undefined)) {
    const onOpenChange = vi.fn()
    renderWithProviders(
      <ConfirmDelete
        open
        onOpenChange={onOpenChange}
        name="Acme"
        description={impactMessage('organization', {
          name: 'Acme',
          contacts: 3,
          deals: 2,
          activities: 5,
        })}
        onConfirm={onConfirm}
      />,
    )
    return { onConfirm, onOpenChange, user: userEvent.setup() }
  }

  it('shows the record name and the impact counts', () => {
    setup()
    expect(screen.getByRole('alertdialog', { name: 'Delete Acme?' })).toBeInTheDocument()
    expect(
      screen.getByText(
        '3 contacts and 2 deals will no longer be linked to an organization. 5 activities will be kept.',
      ),
    ).toBeInTheDocument()
  })

  it('deletes and closes', async () => {
    const { user, onConfirm, onOpenChange } = setup()
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('keeps the dialog open and shows the error when the delete fails', async () => {
    const { user, onOpenChange } = setup(
      vi.fn().mockRejectedValue(new ApiError(500, 'Server error')),
    )
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Server error')
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })
})

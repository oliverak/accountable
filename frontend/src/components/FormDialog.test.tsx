import { zodResolver } from '@hookform/resolvers/zod'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import type { OrganizationInput } from '../api/types'
import { emptyOrganization, organizationSchema } from '../lib/schemas'
import type { OrganizationForm } from '../lib/schemas'
import { renderWithProviders } from '../test/render'
import { TextAreaField, TextField } from './Fields'
import { FormDialog } from './FormDialog'

function Harness({ onSubmit }: { onSubmit: (values: OrganizationInput) => Promise<unknown> }) {
  const [open, setOpen] = useState(false)
  const form = useForm<OrganizationForm, unknown, OrganizationInput>({
    resolver: zodResolver(organizationSchema),
    mode: 'onTouched',
  })
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Add organization
      </button>
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Add organization"
        submitLabel="Save"
        form={form}
        values={emptyOrganization}
        onSubmit={onSubmit}
      >
        <TextField name="name" label="Name" />
        <TextField name="website" label="Website" optional />
        <TextAreaField name="notes" label="Notes" optional />
      </FormDialog>
    </>
  )
}

async function openDialog(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  const user = userEvent.setup()
  renderWithProviders(<Harness onSubmit={onSubmit} />)
  const trigger = screen.getByRole('button', { name: 'Add organization' })
  await user.click(trigger)
  await screen.findByRole('dialog')
  return { user, onSubmit, trigger }
}

describe('FormDialog', () => {
  it('puts focus on the first field', async () => {
    await openDialog()
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveFocus())
  })

  it('submits on Enter with the parsed values and closes', async () => {
    const { user, onSubmit } = await openDialog()
    await user.type(screen.getByLabelText('Name'), 'Acme')
    await user.type(screen.getByLabelText(/Website/), 'acme.com{Enter}')
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(onSubmit.mock.calls[0][0]).toEqual({
      name: 'Acme',
      website: 'https://acme.com',
      industry: null,
      notes: null,
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('submits from a text area with Ctrl+Enter', async () => {
    const { user, onSubmit } = await openDialog()
    await user.type(screen.getByLabelText('Name'), 'Acme')
    await user.type(screen.getByLabelText(/Notes/), 'Big{Control>}{Enter}{/Control}')
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
  })

  it('cancels on Esc without saving and returns focus to the trigger', async () => {
    const { user, onSubmit, trigger } = await openDialog()
    await user.type(screen.getByLabelText('Name'), 'Acme')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onSubmit).not.toHaveBeenCalled()
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('shows browser-side errors under the field', async () => {
    const { user, onSubmit } = await openDialog()
    await user.type(screen.getByLabelText(/Website/), 'acme{Enter}')
    expect(await screen.findByText('Enter a name')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid website, such as acme.com')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows server field errors under the right field and keeps the dialog open', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(
        new ApiError(422, 'Some fields need attention', { website: 'Website already used' }),
      )
    const { user } = await openDialog(onSubmit)
    await user.type(screen.getByLabelText('Name'), 'Acme')
    await user.type(screen.getByLabelText(/Website/), 'acme.com{Enter}')
    const message = await screen.findByText('Website already used')
    expect(screen.getByLabelText(/Website/)).toHaveAttribute('aria-describedby', message.id)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('shows other server errors at the top of the form', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(0, 'Could not reach the server.'))
    const { user } = await openDialog(onSubmit)
    await user.type(screen.getByLabelText('Name'), 'Acme{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.')
  })
})

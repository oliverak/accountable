import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect } from 'vitest'
import { AppRoutes } from '../App'
import { installFakeApi, sampleData } from './fakeApi'
import { renderWithProviders } from './render'

/** Render the app at `path` against a fake API holding `data`. */
export function openPage(path: string, data: Parameters<typeof installFakeApi>[0] = sampleData()) {
  const api = installFakeApi(data)
  renderWithProviders(<AppRoutes />, { path })
  return { api, user: userEvent.setup() }
}

export const dialog = () => screen.getByRole('dialog')

type User = ReturnType<typeof userEvent.setup>

/** Confirm the open delete dialog once it has loaded what the delete affects. */
export async function confirmDelete(user: User) {
  const button = within(await screen.findByRole('alertdialog')).getByRole('button', {
    name: 'Delete',
  })
  await waitFor(() => expect(button).toBeEnabled())
  await user.click(button)
}

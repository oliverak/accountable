import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { installFakeApi, sampleData } from '../../test/fakeApi'
import { makeDeal } from '../../test/factories'
import { renderWithProviders } from '../../test/render'
import { CloseDealDialog } from './CloseDealDialog'

afterEach(() => {
  vi.unstubAllGlobals()
})

const deal = makeDeal({ id: 1, name: 'Acme renewal', main_contact_name: 'Ann Lee' })

function renderDialog(stage: 'won' | 'lost') {
  const api = installFakeApi(sampleData())
  const onClose = vi.fn()
  renderWithProviders(<CloseDealDialog closing={{ deal, stage }} onClose={onClose} />)
  return { api, onClose, user: userEvent.setup() }
}

describe('CloseDealDialog', () => {
  it('says the main contact is now a customer and saves the reason won', async () => {
    const { api, onClose, user } = renderDialog('won')
    expect(screen.getByRole('heading', { name: 'Acme renewal won' })).toBeInTheDocument()
    expect(screen.getByText(/Ann Lee is now a customer/)).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Reason won/), 'Best price')
    await user.click(screen.getByRole('button', { name: 'Save reason' }))
    expect(await screen.findByText('Reason saved')).toBeInTheDocument()
    expect(onClose).toHaveBeenCalled()
    expect(api.requests.at(-1)).toMatchObject({
      method: 'PATCH',
      path: '/deals/1',
      body: { closed_reason: 'Best price' },
    })
  })

  it('closes without a request when no reason is given', async () => {
    const { api, onClose, user } = renderDialog('lost')
    expect(screen.queryByText(/is now a customer/)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Reason lost/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save reason' }))
    expect(onClose).toHaveBeenCalled()
    expect(api.requests).toHaveLength(0)
  })
})

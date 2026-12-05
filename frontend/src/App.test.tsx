import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { renderWithProviders } from './test/render'

// Pages ask the API for data; these tests only look at the shell, so requests never answer.
beforeEach(() => {
  vi.stubGlobal('fetch', () => new Promise(() => {}))
})
afterEach(() => {
  vi.unstubAllGlobals()
})

function renderAt(path: string) {
  return renderWithProviders(<AppRoutes />, { path })
}

function Boom(): never {
  throw new Error('boom')
}

describe('App shell', () => {
  it('shows the icon rail with a labelled link per section', () => {
    renderAt('/')
    for (const name of ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline']) {
      expect(screen.getByRole('link', { name })).toBeInTheDocument()
    }
  })

  it('marks the current section as active', () => {
    renderAt('/pipeline')
    expect(screen.getByRole('link', { name: 'Pipeline' })).toHaveClass('active')
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveClass('active')
    expect(screen.getByRole('heading', { name: 'Pipeline' })).toBeInTheDocument()
  })

  it('keeps the section active on a record page', () => {
    renderAt('/contacts/4')
    expect(screen.getByRole('link', { name: 'Contacts' })).toHaveClass('active')
    expect(screen.getByRole('link', { name: 'Contacts' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveClass('active')
  })
})

describe('ErrorBoundary', () => {
  it('shows "Something went wrong" instead of a blank screen', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    spy.mockRestore()
  })
})

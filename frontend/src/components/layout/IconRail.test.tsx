import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { MODE_STORAGE_KEY } from '../../theme/mode'
import { IconRail } from './IconRail'

const toggle = () => screen.getByRole('button', { name: /switch to (dark|light) mode/i })

describe('IconRail mode toggle', () => {
  it('offers dark mode with a moon while in light mode', () => {
    renderWithProviders(<IconRail />)
    expect(toggle()).toHaveAccessibleName('Switch to dark mode')
    expect(toggle()).toHaveAttribute('data-icon', 'moon')
    expect(document.documentElement).not.toHaveAttribute('data-mode')
  })

  it('switches to dark mode, shows a sun and remembers the choice', async () => {
    renderWithProviders(<IconRail />)
    await userEvent.click(toggle())
    expect(toggle()).toHaveAccessibleName('Switch to light mode')
    expect(toggle()).toHaveAttribute('data-icon', 'sun')
    expect(document.documentElement).toHaveAttribute('data-mode', 'dark')
    expect(localStorage.getItem(MODE_STORAGE_KEY)).toBe('dark')

    await userEvent.click(toggle())
    expect(toggle()).toHaveAccessibleName('Switch to dark mode')
    expect(document.documentElement).not.toHaveAttribute('data-mode')
    expect(localStorage.getItem(MODE_STORAGE_KEY)).toBe('light')
  })

  it('opens in dark mode when dark was saved', () => {
    localStorage.setItem(MODE_STORAGE_KEY, 'dark')
    renderWithProviders(<IconRail />)
    expect(toggle()).toHaveAccessibleName('Switch to light mode')
    expect(document.documentElement).toHaveAttribute('data-mode', 'dark')
  })

  it('names itself in a tooltip on keyboard focus', async () => {
    renderWithProviders(<IconRail />)
    for (let i = 0; i < 6; i++) await userEvent.tab()
    expect(toggle()).toHaveFocus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Switch to dark mode')
  })

  it('comes after the five section links', () => {
    renderWithProviders(<IconRail />)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    const items = within(nav).getAllByRole('link').concat(toggle())
    expect(items.map((item) => item.getAttribute('aria-label'))).toEqual([
      'Dashboard',
      'Organizations',
      'Contacts',
      'Deals',
      'Pipeline',
      'Switch to dark mode',
    ])
    const links = within(nav).getAllByRole('link')
    expect(
      links[4].compareDocumentPosition(toggle()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })
})

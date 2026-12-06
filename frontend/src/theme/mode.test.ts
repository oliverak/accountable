import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import indexHtml from '../../index.html?raw'
import { MODE_STORAGE_KEY, applyMode, readMode, saveMode, useMode } from './mode'

const root = () => document.documentElement

afterEach(() => {
  vi.restoreAllMocks()
})

describe('readMode', () => {
  it('is light when nothing is saved', () => {
    expect(readMode()).toBe('light')
  })

  it('is dark when dark is saved', () => {
    localStorage.setItem(MODE_STORAGE_KEY, 'dark')
    expect(readMode()).toBe('dark')
  })

  it('is light for any other saved value', () => {
    localStorage.setItem(MODE_STORAGE_KEY, 'purple')
    expect(readMode()).toBe('light')
  })

  it('is light when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readMode()).toBe('light')
  })
})

describe('applyMode', () => {
  it('marks the root element in dark mode and clears it in light mode', () => {
    applyMode('dark')
    expect(root()).toHaveAttribute('data-mode', 'dark')
    applyMode('light')
    expect(root()).not.toHaveAttribute('data-mode')
  })
})

describe('saveMode', () => {
  it('saves the mode', () => {
    saveMode('dark')
    expect(localStorage.getItem(MODE_STORAGE_KEY)).toBe('dark')
  })

  it('does not throw when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => saveMode('dark')).not.toThrow()
  })
})

describe('useMode', () => {
  it('starts in light mode when nothing is saved', () => {
    const { result } = renderHook(() => useMode())
    expect(result.current.mode).toBe('light')
    expect(root()).not.toHaveAttribute('data-mode')
  })

  it('starts from the saved mode and applies it', () => {
    localStorage.setItem(MODE_STORAGE_KEY, 'dark')
    const { result } = renderHook(() => useMode())
    expect(result.current.mode).toBe('dark')
    expect(root()).toHaveAttribute('data-mode', 'dark')
  })

  it('toggles, applies and saves the mode', () => {
    const { result } = renderHook(() => useMode())
    act(() => result.current.toggleMode())
    expect(result.current.mode).toBe('dark')
    expect(root()).toHaveAttribute('data-mode', 'dark')
    expect(localStorage.getItem(MODE_STORAGE_KEY)).toBe('dark')

    act(() => result.current.toggleMode())
    expect(result.current.mode).toBe('light')
    expect(root()).not.toHaveAttribute('data-mode')
    expect(localStorage.getItem(MODE_STORAGE_KEY)).toBe('light')
  })
})

describe('the pre-paint script in index.html', () => {
  it('reads the same storage key as mode.ts', () => {
    expect(indexHtml).toContain(`localStorage.getItem('${MODE_STORAGE_KEY}')`)
  })
})

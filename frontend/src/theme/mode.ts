import { useEffect, useState } from 'react'

export type Mode = 'light' | 'dark'

/** Also written in index.html's inline script, which sets the mode before the first paint. */
export const MODE_STORAGE_KEY = 'accountable-mode'

/** The saved mode; light when nothing usable is saved or storage is unavailable. */
export function readMode(): Mode {
  try {
    return localStorage.getItem(MODE_STORAGE_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

/** Tokens switch on the root element, so portals (dialogs, tooltips, toasts) follow too. */
export function applyMode(mode: Mode) {
  if (mode === 'dark') document.documentElement.setAttribute('data-mode', 'dark')
  else document.documentElement.removeAttribute('data-mode')
}

export function saveMode(mode: Mode) {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode)
  } catch {
    // Storage is blocked: the mode still applies until the page is closed.
  }
}

export function useMode() {
  const [mode, setMode] = useState(readMode)

  useEffect(() => applyMode(mode), [mode])

  function toggleMode() {
    const next: Mode = mode === 'dark' ? 'light' : 'dark'
    saveMode(next)
    setMode(next)
  }

  return { mode, toggleMode }
}

import { useCallback, useLayoutEffect, useRef } from 'react'

/**
 * Q2: when a dialog opened from code closes, focus goes back to whatever had it
 * before (the button that opened it). Radix does this only for its own Trigger.
 * A layout effect runs before Radix moves focus into the dialog.
 */
export function useReturnFocus(open: boolean) {
  const returnTo = useRef<HTMLElement | null>(null)

  useLayoutEffect(() => {
    if (open) returnTo.current = document.activeElement as HTMLElement | null
  }, [open])

  return useCallback((event: Event) => {
    const target = returnTo.current
    if (target && target.isConnected && target !== document.body) {
      event.preventDefault()
      target.focus()
    }
  }, [])
}

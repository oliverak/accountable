import * as RadixToast from '@radix-ui/react-toast'
import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import { ToastContext } from './useToast'
import type { Tone } from './useToast'

type Message = { id: number; text: string; tone: Tone }

let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([])

  const show = useCallback((text: string, tone: Tone = 'info') => {
    setMessages((current) => [...current, { id: nextId++, text, tone }])
  }, [])
  const api = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={api}>
      <RadixToast.Provider duration={5000} swipeDirection="right">
        {children}
        {messages.map((message) => (
          <RadixToast.Root
            key={message.id}
            className="toast"
            data-tone={message.tone}
            type={message.tone === 'error' ? 'foreground' : 'background'}
            onOpenChange={(open) => {
              if (!open) setMessages((current) => current.filter((m) => m.id !== message.id))
            }}
          >
            <RadixToast.Description>{message.text}</RadixToast.Description>
            <RadixToast.Close aria-label="Dismiss">Dismiss</RadixToast.Close>
          </RadixToast.Root>
        ))}
        <RadixToast.Viewport className="toast-viewport" />
      </RadixToast.Provider>
    </ToastContext.Provider>
  )
}

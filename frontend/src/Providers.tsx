import * as Tooltip from '@radix-ui/react-tooltip'
import { QueryClientProvider } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { createQueryClient } from './api/queryClient'
import { ToastProvider } from './components/Toast'

/** Everything a screen needs around it: data cache, tooltips, toasts. */
export function Providers({ children, client }: { children: ReactNode; client?: QueryClient }) {
  const [fallback] = useState(createQueryClient)
  return (
    <QueryClientProvider client={client ?? fallback}>
      <Tooltip.Provider delayDuration={200}>
        <ToastProvider>{children}</ToastProvider>
      </Tooltip.Provider>
    </QueryClientProvider>
  )
}

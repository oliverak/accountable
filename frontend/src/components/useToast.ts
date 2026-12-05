import { createContext, useContext } from 'react'

export type Tone = 'info' | 'error'
export type ToastApi = { show: (text: string, tone?: Tone) => void }

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast must be used inside ToastProvider')
  return api
}

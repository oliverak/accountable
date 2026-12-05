import type { ReactNode } from 'react'

type Props = {
  title: string
  text?: ReactNode
  action?: ReactNode
  compact?: boolean
}

export function EmptyState({ title, text, action, compact = false }: Props) {
  return (
    <div className={compact ? 'empty-state compact' : 'empty-state'} role="status">
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {action}
    </div>
  )
}

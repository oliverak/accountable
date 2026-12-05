import type { ReactNode } from 'react'

type Props = { title: string; note?: ReactNode; actions?: ReactNode }

export function PageHeader({ title, note, actions }: Props) {
  return (
    <header className="page-header">
      <h1>
        {title}
        {note ? <small>{note}</small> : null}
      </h1>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  )
}

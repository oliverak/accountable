import type { CSSProperties, ReactNode } from 'react'

type Props = {
  title?: ReactNode
  subtitle?: ReactNode
  aside?: ReactNode
  span?: number
  dark?: boolean
  className?: string
  style?: CSSProperties
  children: ReactNode
}

export function Tile({
  title,
  subtitle,
  aside,
  span,
  dark = false,
  className = '',
  style,
  children,
}: Props) {
  return (
    <section
      className={`tile${dark ? ' tile-dark' : ''} ${className}`.trim()}
      style={{ ...(span ? { gridColumn: `span ${span}` } : {}), ...style }}
    >
      {title || aside ? (
        <header className="tile-header">
          <div>
            {title ? <h2>{title}</h2> : null}
            {subtitle ? <div className="tile-subtitle">{subtitle}</div> : null}
          </div>
          {aside}
        </header>
      ) : null}
      {children}
    </section>
  )
}

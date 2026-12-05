import * as Tooltip from '@radix-ui/react-tooltip'
import { Building2, Columns3, HandCoins, LayoutDashboard, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router'

type Section = { to: string; label: string; icon: LucideIcon }

const sections: Section[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/organizations', label: 'Organizations', icon: Building2 },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/deals', label: 'Deals', icon: HandCoins },
  { to: '/pipeline', label: 'Pipeline', icon: Columns3 },
]

function isCurrent(pathname: string, to: string): boolean {
  return to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)
}

export function IconRail() {
  const { pathname } = useLocation()
  return (
    <nav className="rail" aria-label="Main">
      <div className="rail-mark" aria-hidden="true">
        A
      </div>
      {sections.map(({ to, label, icon: Icon }) => (
        <Tooltip.Root key={to}>
          <Tooltip.Trigger asChild>
            <Link
              to={to}
              aria-label={label}
              aria-current={isCurrent(pathname, to) ? 'page' : undefined}
              className={isCurrent(pathname, to) ? 'rail-item active' : 'rail-item'}
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content side="right" sideOffset={8} className="tooltip">
              {label}
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      ))}
    </nav>
  )
}

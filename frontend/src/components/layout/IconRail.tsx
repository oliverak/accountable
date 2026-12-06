import * as Tooltip from '@radix-ui/react-tooltip'
import { Building2, Columns3, HandCoins, LayoutDashboard, Moon, Sun, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactElement } from 'react'
import { Link, useLocation } from 'react-router'
import { useMode } from '../../theme/mode'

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

/** Design decision 15: every rail item names itself on hover and keyboard focus. */
function RailTooltip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side="right" sideOffset={8} className="tooltip">
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

/** Design decision 20: a moon in light mode, a sun in dark mode, at the bottom of the rail. */
function ModeToggle() {
  const { mode, toggleMode } = useMode()
  const label = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  const Icon = mode === 'dark' ? Sun : Moon
  return (
    <RailTooltip label={label}>
      <button
        type="button"
        className="rail-item rail-toggle"
        aria-label={label}
        data-icon={mode === 'dark' ? 'sun' : 'moon'}
        onClick={toggleMode}
      >
        <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
      </button>
    </RailTooltip>
  )
}

export function IconRail() {
  const { pathname } = useLocation()
  return (
    <nav className="rail" aria-label="Main">
      <div className="rail-mark" aria-hidden="true">
        A
      </div>
      {sections.map(({ to, label, icon: Icon }) => (
        <RailTooltip key={to} label={label}>
          <Link
            to={to}
            aria-label={label}
            aria-current={isCurrent(pathname, to) ? 'page' : undefined}
            className={isCurrent(pathname, to) ? 'rail-item active' : 'rail-item'}
          >
            <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </RailTooltip>
      ))}
      <ModeToggle />
    </nav>
  )
}

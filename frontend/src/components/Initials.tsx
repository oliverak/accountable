import * as Tooltip from '@radix-ui/react-tooltip'
import { initials } from '../lib/format'

export function Initials({ name }: { name: string }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <span className="initials" aria-label={name} title={name}>
          {initials(name)}
        </span>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tooltip" sideOffset={6}>
          {name}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

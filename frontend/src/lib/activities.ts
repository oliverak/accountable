import { ArrowRightLeft, Mail, Phone, StickyNote } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ActivityType } from '../api/types'

/** Type icon and color (spec 7.3): Cerulean stage change, Sea Green call, Marigold email, Coral note. */
export const ACTIVITY_STYLE: Record<
  ActivityType,
  { icon: LucideIcon; background: string; color: string; label: string }
> = {
  stage_change: {
    icon: ArrowRightLeft,
    background: 'var(--cerulean)',
    color: 'var(--on-fill)',
    label: 'Stage change',
  },
  call: { icon: Phone, background: 'var(--sea-green)', color: 'var(--midnight)', label: 'Call' },
  email: { icon: Mail, background: 'var(--marigold)', color: 'var(--midnight)', label: 'Email' },
  note: { icon: StickyNote, background: 'var(--coral)', color: 'var(--midnight)', label: 'Note' },
}

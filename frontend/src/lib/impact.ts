import type { DeleteImpact, RecordKind } from '../api/types'
import { plural } from './format'

/** T5: what happens to linked records, with counts. */
export function impactMessage(kind: RecordKind, impact: DeleteImpact): string {
  const sentences: string[] = []
  if (kind === 'organization') {
    const linked = [
      impact.contacts ? plural(impact.contacts, 'contact') : '',
      impact.deals ? plural(impact.deals, 'deal') : '',
    ].filter(Boolean)
    if (linked.length)
      sentences.push(`${linked.join(' and ')} will no longer be linked to an organization.`)
  }
  if (kind === 'contact' && impact.deals) {
    sentences.push(`${plural(impact.deals, 'deal')} will no longer have a main contact.`)
  }
  if (impact.activities) {
    sentences.push(`${plural(impact.activities, 'activity', 'activities')} will be kept.`)
  }
  return sentences.length ? sentences.join(' ') : 'No other records are affected.'
}

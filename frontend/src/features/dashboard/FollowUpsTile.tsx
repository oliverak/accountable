import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useUpdateActivity } from '../../api/hooks'
import type { Activity, FollowUp } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { useToast } from '../../components/useToast'
import { ACTIVITY_STYLE } from '../../lib/activities'
import { formatDue, formatShortDate } from '../../lib/format'

const STATE_COLOR = {
  overdue: 'var(--raspberry)',
  today: 'var(--marigold)',
  upcoming: 'var(--mist)',
}
const SHOWN = 6

/** Link to the contact or deal an activity belongs to, or its saved name once that is deleted. */
export function SubjectLink({ activity }: { activity: Activity }) {
  if (activity.deal_id !== null)
    return <Link to={`/deals/${activity.deal_id}`}>{activity.deal_name}</Link>
  if (activity.contact_id !== null)
    return <Link to={`/contacts/${activity.contact_id}`}>{activity.contact_name}</Link>
  return <span className="deleted-subject">{activity.subject_label} (deleted)</span>
}

/** D5: open follow-ups, overdue first, each with a Done button. */
export function FollowUpsTile({ followUps }: { followUps: FollowUp[] }) {
  const update = useUpdateActivity()
  const toast = useToast()
  const [showAll, setShowAll] = useState(false)
  const count = (state: FollowUp['due_state']) =>
    followUps.filter((f) => f.due_state === state).length
  const shown = showAll ? followUps : followUps.slice(0, SHOWN)

  const done = async (followUp: FollowUp) => {
    try {
      await update.mutateAsync({ id: followUp.id, follow_up_done: true })
      toast.show('Follow-up marked done')
    } catch {
      toast.show('Could not mark the follow-up done. Try again.', 'error')
    }
  }

  return (
    <section className="tile" aria-labelledby="followups-title" style={{ gridColumn: 'span 6' }}>
      <header className="tile-header">
        <div>
          <h2 id="followups-title">Follow-ups</h2>
          {followUps.length > 0 ? (
            <div className="tile-subtitle">
              {count('overdue')} overdue · {count('today')} today · {count('upcoming')} upcoming
            </div>
          ) : null}
        </div>
      </header>
      {followUps.length === 0 ? (
        <EmptyState
          compact
          title="No follow-ups due"
          text="Add a follow-up date when you log a call, email or note."
          action={
            <Link className="btn btn-ghost btn-small" to="/contacts">
              Go to contacts
            </Link>
          }
        />
      ) : (
        <>
          <ul className="follow-ups" aria-label="Open follow-ups">
            {shown.map((f) => (
              <li key={f.id} data-state={f.due_state}>
                <span
                  className="state-dot"
                  style={{ background: STATE_COLOR[f.due_state] }}
                  aria-hidden="true"
                />
                <div className="follow-up-text">
                  <div className="t">{f.description}</div>
                  <div className="s">
                    {ACTIVITY_STYLE[f.type].label} · <SubjectLink activity={f} />
                  </div>
                </div>
                <div className="follow-up-end">
                  <span className={`due due-${f.due_state}`}>
                    {f.due_state === 'upcoming'
                      ? formatShortDate(f.follow_up_date)
                      : formatDue(f.due_in_days)}
                  </span>
                  <button
                    type="button"
                    className="done-button"
                    aria-label={`Mark done: ${f.description}`}
                    onClick={() => done(f)}
                  >
                    <Check size={12} aria-hidden="true" /> Done
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {followUps.length > SHOWN ? (
            <button
              type="button"
              className="btn btn-quiet btn-small show-more"
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? 'Show fewer' : `Show all ${followUps.length}`}
            </button>
          ) : null}
        </>
      )}
    </section>
  )
}

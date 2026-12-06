import { Check, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useDeleteActivity, useUpdateActivity } from '../api/hooks'
import type { Activity, ActivityType } from '../api/types'
import { ACTIVITY_STYLE } from '../lib/activities'
import { daysFrom, todayISO } from '../lib/dates'
import { formatDate, formatDateTime, formatDue } from '../lib/format'
import { ActivityDialog } from './ActivityForm'
import { ConfirmDelete } from './ConfirmDelete'
import { EmptyState } from './EmptyState'
import { useToast } from './useToast'

export function ActivityIcon({ type }: { type: ActivityType }) {
  const style = ACTIVITY_STYLE[type]
  const Icon = style.icon
  return (
    <span
      className="type-icon"
      style={{ background: style.background, color: style.color }}
      title={style.label}
    >
      <Icon size={15} aria-hidden="true" />
      <span className="visually-hidden">{style.label}</span>
    </span>
  )
}

type Props = {
  activities: Activity[]
  subject: { contact_id: number } | { deal_id: number }
  /** On a contact's page, entries logged on their deals name the deal. */
  showDeals?: boolean
}

/** R5: newest first, type icon, when, follow-up and its state; notes, calls and emails can be edited and deleted. */
export function Timeline({ activities, subject, showDeals = false }: Props) {
  const [logging, setLogging] = useState(false)
  const [editing, setEditing] = useState<Activity | null>(null)
  const [deleting, setDeleting] = useState<Activity | null>(null)
  const update = useUpdateActivity()
  const remove = useDeleteActivity()
  const toast = useToast()
  const today = todayISO()

  const markDone = async (activity: Activity) => {
    try {
      await update.mutateAsync({ id: activity.id, follow_up_done: true })
      toast.show('Follow-up marked done')
    } catch {
      toast.show('Could not mark the follow-up done. Try again.', 'error')
    }
  }

  return (
    <section className="tile">
      <header className="tile-header">
        <h2>Timeline</h2>
        <button
          type="button"
          className="btn btn-primary btn-small"
          onClick={() => setLogging(true)}
        >
          Log activity
        </button>
      </header>

      {activities.length === 0 ? (
        <EmptyState
          compact
          title="Nothing logged yet"
          text="Log a note, call or email to start the timeline."
        />
      ) : (
        <ol className="timeline" aria-label="Timeline">
          {activities.map((activity) => {
            const editable = activity.type !== 'stage_change'
            const due = activity.follow_up_date
            const days = due ? daysFrom(today, due) : 0
            const dueState = activity.follow_up_done
              ? 'done'
              : days < 0
                ? 'overdue'
                : days === 0
                  ? 'today'
                  : 'upcoming'
            return (
              <li key={activity.id}>
                <ActivityIcon type={activity.type} />
                <div>
                  <div className="text">{activity.description}</div>
                  <div className="meta">
                    <time dateTime={activity.occurred_at}>
                      {formatDateTime(activity.occurred_at)}
                    </time>
                    {showDeals && activity.deal_id !== null ? (
                      <span>
                        on <Link to={`/deals/${activity.deal_id}`}>{activity.deal_name}</Link>
                      </span>
                    ) : null}
                    {due ? (
                      <span className="follow-up" data-state={dueState}>
                        Follow up {formatDate(due)}
                        {activity.follow_up_done ? ' (done)' : ` (${formatDue(days)})`}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="entry-actions">
                  {due && !activity.follow_up_done ? (
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Mark follow-up done: ${activity.description}`}
                      onClick={() => markDone(activity)}
                    >
                      <Check size={15} aria-hidden="true" />
                    </button>
                  ) : null}
                  {editable ? (
                    <>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Edit activity: ${activity.description}`}
                        onClick={() => setEditing(activity)}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Delete activity: ${activity.description}`}
                        onClick={() => setDeleting(activity)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>
      )}

      <ActivityDialog open={logging} onOpenChange={setLogging} subject={subject} />
      <ActivityDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        subject={subject}
        activity={editing}
      />
      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        name="this activity"
        description="It will be removed from the timeline and the dashboard."
        onConfirm={async () => {
          if (!deleting) return
          await remove.mutateAsync(deleting.id)
          toast.show('Activity deleted')
        }}
      />
    </section>
  )
}

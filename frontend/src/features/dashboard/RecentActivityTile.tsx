import type { Activity } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { ActivityIcon } from '../../components/Timeline'
import { formatAgo, formatDateTime } from '../../lib/format'
import { SubjectLink } from './FollowUpsTile'

/** D6: the 10 most recent activities of any type, including stage changes and unlinked entries. */
export function RecentActivityTile({ activities }: { activities: Activity[] }) {
  return (
    <section className="tile" aria-labelledby="recent-title" style={{ gridColumn: 'span 6' }}>
      <header className="tile-header">
        <div>
          <h2 id="recent-title">Recent activity</h2>
          <div className="tile-subtitle">Including stage changes</div>
        </div>
      </header>
      {activities.length === 0 ? (
        <EmptyState
          compact
          title="No activity yet"
          text="Calls, emails, notes and stage changes show here."
        />
      ) : (
        <ol className="recent-activity" aria-label="Recent activity">
          {activities.map((a) => (
            <li key={a.id}>
              <ActivityIcon type={a.type} />
              <div>
                <div className="t">
                  <b>
                    <SubjectLink activity={a} />
                  </b>{' '}
                  · {a.description}
                </div>
                <time className="s" dateTime={a.occurred_at} title={formatDateTime(a.occurred_at)}>
                  {formatAgo(a.occurred_at)}
                </time>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

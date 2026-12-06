import { useDashboard } from '../../api/hooks'
import { PageHeader } from '../../components/layout/PageHeader'
import { LoadError, Loading } from '../../components/QueryState'
import { formatLongDate } from '../../lib/format'
import { DealsClosedTile } from './DealsClosedTile'
import { ExpectedRevenueTile } from './ExpectedRevenueTile'
import { FollowUpsTile } from './FollowUpsTile'
import { FunnelTile } from './FunnelTile'
import { OpenPipelineTile } from './OpenPipelineTile'
import { RecentActivityTile } from './RecentActivityTile'
import { RevenueTile } from './RevenueTile'

/** The landing page (section 2.4): a bento grid that follows Mockup C. */
export function DashboardPage() {
  const query = useDashboard()

  return (
    <>
      <PageHeader
        title="Dashboard"
        note={query.data ? formatLongDate(query.data.today) : undefined}
      />
      {query.isPending ? (
        <Loading />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <div className="bento">
          <RevenueTile revenue={query.data.revenue} months={query.data.months} />
          <div className="kpi-stack">
            <OpenPipelineTile open={query.data.open} />
            <ExpectedRevenueTile open={query.data.open} />
          </div>
          <FunnelTile funnel={query.data.funnel} />
          <DealsClosedTile months={query.data.months} />
          <FollowUpsTile followUps={query.data.follow_ups} />
          <RecentActivityTile activities={query.data.recent_activity} />
        </div>
      )}
    </>
  )
}

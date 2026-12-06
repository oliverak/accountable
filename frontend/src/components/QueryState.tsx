import { Link } from 'react-router'
import { ApiError, errorMessage } from '../api/client'
import { EmptyState } from './EmptyState'

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      {label}
    </div>
  )
}

type LoadErrorProps = {
  error: unknown
  onRetry: () => void
  notFound?: { what: string; backTo: string; backLabel: string }
}

/** A failed load: "not found" for a missing record, otherwise the reason and a retry. */
export function LoadError({ error, onRetry, notFound }: LoadErrorProps) {
  if (notFound && error instanceof ApiError && error.status === 404) {
    return (
      <div className="tile">
        <EmptyState
          title={`This ${notFound.what} no longer exists`}
          text="It may have been deleted."
          action={
            <Link className="btn btn-primary" to={notFound.backTo}>
              {notFound.backLabel}
            </Link>
          }
        />
      </div>
    )
  }
  return (
    <div className="tile">
      <EmptyState
        title="Could not load this page"
        text={errorMessage(error)}
        action={
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Try again
          </button>
        }
      />
    </div>
  )
}

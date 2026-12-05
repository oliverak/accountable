import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { failed: boolean }

/** V3: an unhandled error shows this panel instead of a blank screen. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled error', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="tile error-panel" role="alert">
        <h1 style={{ fontSize: 22, margin: '0 0 6px' }}>Something went wrong</h1>
        <p className="muted" style={{ margin: '0 0 16px' }}>
          The page ran into a problem. Your data is safe. Reload to try again.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    )
  }
}

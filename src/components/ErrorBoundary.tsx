import { Component } from 'react'
import type { ReactNode } from 'react'
import { reportError } from '../api'
import { ErrorState } from './ui'

/* Catches a crash anywhere in the app. Shows no technical details. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    reportError(String(error))
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="grid min-h-dvh place-items-center bg-surface">
        <ErrorState title="around stopped working" body="Try again to reload it. Your check-ins on this phone are kept." onRetry={() => window.location.reload()} />
      </main>
    )
  }
}

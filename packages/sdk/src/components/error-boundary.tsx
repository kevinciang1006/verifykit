import { Component, type ErrorInfo, type ReactNode } from 'react'
import { VerifyKitError } from '../types'
import { Button } from './primitives/button'
import styles from '../styles/components.module.css'

interface Props {
  children: ReactNode
  fallbackLabel?: string
  onError?: ((error: VerifyKitError) => void) | undefined
}

interface State {
  hasError: boolean
  error: VerifyKitError | null
}

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: unknown): State {
    const wrapped = error instanceof VerifyKitError ? error : new VerifyKitError('UNKNOWN', 'Unexpected error', error)
    return { hasError: true, error: wrapped }
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    const wrapped = error instanceof VerifyKitError ? error : new VerifyKitError('UNKNOWN', 'Unexpected error', error)
    this.props.onError?.(wrapped)
    if (typeof console !== 'undefined') console.error('VerifyKit error boundary:', wrapped, info)
  }

  reset = () => this.setState({ hasError: false, error: null })

  override render() {
    if (this.state.hasError) {
      return (
        <div className={styles.error} role="alert">
          <strong>{this.props.fallbackLabel ?? 'Something went wrong'}</strong>
          <span>{this.state.error?.message ?? 'An unknown error occurred'}</span>
          <Button onClick={this.reset}>Try again</Button>
        </div>
      )
    }
    return this.props.children
  }
}

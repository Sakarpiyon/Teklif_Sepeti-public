import { Component, type ErrorInfo, type ReactNode } from 'react'

type ErrorBoundaryProps = {
  children: ReactNode
  fallback?: ReactNode
  label?: string
}

type ErrorBoundaryState = {
  hasError: boolean
  message: string
  componentStack: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
    componentStack: '',
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message = error instanceof Error ? error.message : 'Bilinmeyen bir hata olustu.'
    return { hasError: true, message, componentStack: '' }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    const message = error instanceof Error ? error.message : 'Bilinmeyen bir hata olustu.'
    this.setState({ componentStack: info.componentStack ?? '', message })
    // eslint-disable-next-line no-console
    console.error('UI ErrorBoundary yakaladi:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div
            style={{
              position: 'fixed',
              right: 16,
              bottom: 16,
              zIndex: 2147483647,
              maxWidth: 420,
              padding: '12px 14px',
              background: '#1f2937',
              color: '#f9fafb',
              border: '1px solid #374151',
              borderRadius: 10,
              fontSize: 12,
              whiteSpace: 'pre-wrap',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: 6 }}>UI hata verdi{this.props.label ? `: ${this.props.label}` : ''}</div>
            <div style={{ opacity: 0.9, lineHeight: 1.4 }}>{this.state.message}</div>
            {this.state.componentStack && (
              <div style={{ marginTop: 8, opacity: 0.8 }}>{this.state.componentStack}</div>
            )}
          </div>
        )
      )
    }

    return this.props.children
  }
}

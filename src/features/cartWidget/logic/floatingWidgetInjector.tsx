import { createRoot, type Root } from 'react-dom/client'
import { CartOverlay } from '../components/CartOverlay'
import { ErrorBoundary } from '../../../shared/components/ErrorBoundary'

let root: Root | null = null
let container: HTMLDivElement | null = null

export function showFloatingWidget() {
  if (container) return
  container = document.createElement('div')
  container.id = 'b2b-floating-widget'
  container.setAttribute('data-offer-ui', 'true')
  document.body.appendChild(container)
  root = createRoot(container)
  root.render(
    <ErrorBoundary>
      <CartOverlay />
    </ErrorBoundary>
  )
}

export function hideFloatingWidget() {
  root?.unmount()
  root = null
  container?.remove()
  container = null
}

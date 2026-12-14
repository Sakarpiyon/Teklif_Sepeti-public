import { createRoot, type Root } from 'react-dom/client'
import { OfferModeBadge } from '../components/OfferModeBadge'

let root: Root | null = null
let container: HTMLDivElement | null = null

export function showOfferModeBadge() {
  if (container) return
  container = document.createElement('div')
  container.id = 'b2b-offer-mode-badge'
  container.setAttribute('data-offer-ui', 'true')
  document.body.appendChild(container)
  root = createRoot(container)
  root.render(<OfferModeBadge />)
}

export function hideOfferModeBadge() {
  root?.unmount()
  root = null
  container?.remove()
  container = null
}

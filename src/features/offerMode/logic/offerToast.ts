let toastTimer: number | null = null
let container: HTMLDivElement | null = null

function ensureContainer() {
  if (container) return
  container = document.createElement('div')
  container.id = 'b2b-offer-toast'
  container.setAttribute('data-offer-ui', 'true')
  container.style.position = 'fixed'
  container.style.right = '16px'
  container.style.bottom = '64px'
  container.style.zIndex = '2147483646'
  container.style.background = 'rgba(15, 23, 42, 0.92)'
  container.style.color = '#f8fafc'
  container.style.border = '1px solid rgba(148, 163, 184, 0.35)'
  container.style.borderRadius = '10px'
  container.style.padding = '10px 12px'
  container.style.fontSize = '12px'
  container.style.boxShadow = '0 12px 24px rgba(15, 23, 42, 0.18)'
  container.style.opacity = '0'
  container.style.transition = 'opacity 0.2s ease'
  container.style.pointerEvents = 'none'
  document.body.appendChild(container)
}

export function showOfferToast(message: string) {
  ensureContainer()
  if (!container) return
  container.textContent = message
  container.style.opacity = '1'
  container.style.pointerEvents = 'auto'
  if (toastTimer) {
    window.clearTimeout(toastTimer)
  }
  toastTimer = window.setTimeout(() => {
    if (container) {
      container.style.opacity = '0'
      container.style.pointerEvents = 'none'
    }
  }, 3500)
}

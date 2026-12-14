type PickerCallbacks = {
  onSelect: (element: Element) => void
  onCancel?: () => void
}

export class VisualPicker {
  private highlight: HTMLDivElement
  private active = false
  private callbacks: PickerCallbacks

  constructor(callbacks: PickerCallbacks) {
    this.callbacks = callbacks
    this.highlight = document.createElement('div')
    this.highlight.style.position = 'fixed'
    this.highlight.style.pointerEvents = 'none'
    this.highlight.style.border = '2px solid #38bdf8'
    this.highlight.style.borderRadius = '4px'
    this.highlight.style.zIndex = '2147483646'
    this.highlight.style.display = 'none'
  }

  start() {
    if (this.active) return
    this.active = true
    document.body.appendChild(this.highlight)
    document.addEventListener('mousemove', this.handleMove, true)
    document.addEventListener('click', this.handleClick, true)
    document.addEventListener('keydown', this.handleKey, true)
  }

  stop() {
    if (!this.active) return
    this.active = false
    document.removeEventListener('mousemove', this.handleMove, true)
    document.removeEventListener('click', this.handleClick, true)
    document.removeEventListener('keydown', this.handleKey, true)
    this.highlight.remove()
  }

  private handleMove = (event: MouseEvent) => {
    const target = event.target
    if (!(target instanceof Element)) return
    if (this.isExcluded(target)) {
      this.highlight.style.display = 'none'
      return
    }
    const rect = target.getBoundingClientRect()
    this.highlight.style.display = 'block'
    this.highlight.style.top = `${rect.top}px`
    this.highlight.style.left = `${rect.left}px`
    this.highlight.style.width = `${rect.width}px`
    this.highlight.style.height = `${rect.height}px`
  }

  private handleClick = (event: MouseEvent) => {
    const target = event.target
    if (!(target instanceof Element)) return
    if (this.isExcluded(target)) return
    event.preventDefault()
    event.stopPropagation()
    this.callbacks.onSelect(target)
  }

  private handleKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      this.callbacks.onCancel?.()
    }
  }

  private isExcluded(target: Element): boolean {
    return Boolean(target.closest('[data-training-ui="true"]'))
  }
}

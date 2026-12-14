import type { ContextTrainingConfig, TrainingContext } from '../../../shared/types/training'
import { scrapeAndLog } from './scraper'

const BUTTON_ATTR = 'data-offer-button'
function relaxSelector(selector: string): string {
  let value = selector
  value = value.replace(/:nth-child\(\d+\)/g, '')
  value = value.replace(/:nth-of-type\(\d+\)/g, '')
  value = value.replace(/\[href=['"][^'"]+['"]\]/g, '')
  value = value.replace(/\[data-[^\]]+\]/g, '')
  value = value.replace(/\[aria-[^\]]+\]/g, '')
  value = value.replace(/\[title=['"][^'"]+['"]\]/g, '')
  value = value.replace(/\[alt=['"][^'"]+['"]\]/g, '')
  value = value.replace(/\s{2,}/g, ' ').trim()
  return value
}

const HOVER_ATTR = 'data-offer-hover'

function createOfferButton(config: ContextTrainingConfig, context: TrainingContext, target: Element) {
  const button = document.createElement('button')
  button.textContent = '+Teklife Ekle'
  button.setAttribute(BUTTON_ATTR, 'true')
  button.style.padding = '6px 10px'
  button.style.borderRadius = '6px'
  button.style.border = '1px solid #2563eb'
  button.style.background = '#dbeafe'
  button.style.color = '#1e3a8a'
  button.style.cursor = 'pointer'
  button.style.zIndex = '9999'
  button.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (typeof button.animate === 'function') {
      button.animate([{ transform: 'scale(0.96)' }, { transform: 'scale(1)' }], { duration: 160 })
    }
    scrapeAndLog(config, context, target)
  })
  return button
}

function safeQuerySelectorAll(selector: string, root: ParentNode = document): Element[] {
  try {
    const nodes = Array.from(root.querySelectorAll(selector))
    if (nodes.length > 0) return nodes
    const relaxed = relaxSelector(selector)
    if (relaxed && relaxed != selector) {
      return Array.from(root.querySelectorAll(relaxed))
    }
    return nodes
  } catch {
    return []
  }
}

function containsAny(root: Element, nodes: Element[]): boolean {
  return nodes.some((node) => root.contains(node))
}

function findCardRoot(target: Element, nameNodes: Element[], priceNodes: Element[], imageNodes: Element[]): Element {
  let current: Element | null = target
  while (current && current !== document.body) {
    const hasName = containsAny(current, nameNodes)
    const hasPrice = containsAny(current, priceNodes)
    const hasImage = containsAny(current, imageNodes)
    if (hasPrice && (hasName || hasImage)) return current
    current = current.parentElement
  }
  return document.body
}

function ensureHoverHost(host: HTMLElement) {
  if (host.getAttribute(HOVER_ATTR) === 'true') return
  host.setAttribute(HOVER_ATTR, 'true')
  const computed = window.getComputedStyle(host)
  if (computed.position === 'static') {
    host.style.position = 'relative'
  }
}

function positionButtonNearPrice(host: HTMLElement, button: HTMLButtonElement, priceEl: Element | null) {
  if (!priceEl) {
    button.style.bottom = '12px'
    button.style.left = '50%'
    button.style.transform = 'translateX(-50%)'
    return
  }
  const hostRect = host.getBoundingClientRect()
  const priceRect = priceEl.getBoundingClientRect()
  const top = Math.max(0, priceRect.bottom - hostRect.top + 6)
  const left = priceRect.left - hostRect.left + priceRect.width / 2
  button.style.top = `${top}px`
  button.style.left = `${left}px`
  button.style.transform = 'translateX(-50%)'
}

function injectHoverButton(host: HTMLElement, config: ContextTrainingConfig, priceEl: Element | null) {
  if (host.querySelector(`[${BUTTON_ATTR}="true"]`)) return
  ensureHoverHost(host)
  const button = createOfferButton(config, 'productList', host)
  button.style.position = 'absolute'
  button.style.opacity = '0'
  button.style.pointerEvents = 'none'
  button.style.transition = 'opacity 0.15s ease'

  const show = () => {
    positionButtonNearPrice(host, button, priceEl)
    button.style.opacity = '1'
    button.style.pointerEvents = 'auto'
  }
  const hide = () => {
    button.style.opacity = '0'
    button.style.pointerEvents = 'none'
  }

  host.addEventListener('mouseenter', show)
  host.addEventListener('mouseleave', hide)
  button.addEventListener('mouseenter', show)
  button.addEventListener('mouseleave', hide)

  host.appendChild(button)
}

function injectInlineButton(target: HTMLElement, config: ContextTrainingConfig, context: TrainingContext) {
  const next = target.nextElementSibling
  if (next instanceof HTMLElement && next.getAttribute(BUTTON_ATTR) === 'true') {
    return
  }
  target.insertAdjacentElement('afterend', createOfferButton(config, context, target))
}

function collectCardRoots(config: ContextTrainingConfig): { roots: Set<Element>; priceNodes: Element[] } {
  const roots = new Set<Element>()
  const nameNodes = safeQuerySelectorAll(config.selectors.productName.css)
  const priceNodes = safeQuerySelectorAll(config.selectors.price.css)
  const imageNodes = safeQuerySelectorAll(config.selectors.productImage.css)
  const targetNodes = safeQuerySelectorAll(config.injection.targetCss)

  const candidates = [...nameNodes, ...targetNodes]
  candidates.forEach((node) => {
    const root = findCardRoot(node, nameNodes, priceNodes, imageNodes)
    if (root !== document.body) {
      roots.add(root)
    }
  })

  return { roots, priceNodes }
}

function injectForList(config: ContextTrainingConfig) {
  const { roots, priceNodes } = collectCardRoots(config)
  if (roots.size > 0) {
    roots.forEach((root) => {
      if (root instanceof HTMLElement) {
        const priceEl = priceNodes.find((node) => root.contains(node)) ?? null
        injectHoverButton(root, config, priceEl)
      }
    })
    return
  }

  safeQuerySelectorAll(config.injection.targetCss).forEach((target) => {
    if (target instanceof HTMLElement) {
      injectInlineButton(target, config, 'productList')
    }
  })
}

function injectForDetail(config: ContextTrainingConfig) {
  safeQuerySelectorAll(config.injection.targetCss).forEach((target) => {
    if (target instanceof HTMLElement) {
      injectInlineButton(target, config, 'productDetail')
    }
  })
}

export function injectOfferButtons(config: ContextTrainingConfig, context: TrainingContext) {
  if (context === 'productList') {
    injectForList(config)
    return
  }
  injectForDetail(config)
}

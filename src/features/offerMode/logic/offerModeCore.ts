import { getTrainingMap } from '../../../shared/services/storage/trainingStorage'
import { hideFloatingWidget, showFloatingWidget } from '../../cartWidget/logic/floatingWidgetInjector'
import { injectOfferButtons } from './buttonInjector'
import { detectContext } from './contextDetector'
import { hideOfferModeBadge, showOfferModeBadge } from './offerModeBadgeInjector'

type ContextResult = ReturnType<typeof detectContext>

type ContextMap = Parameters<typeof detectContext>[0]

let offerModeDisabled = false
let listObserver: MutationObserver | null = null
let listObserverTimer: number | null = null

function stopListObserver() {
  if (listObserver) {
    listObserver.disconnect()
    listObserver = null
  }
  if (listObserverTimer) {
    window.clearTimeout(listObserverTimer)
    listObserverTimer = null
  }
}

function scheduleListInjection(config: Parameters<typeof injectOfferButtons>[0]) {
  if (listObserverTimer) {
    window.clearTimeout(listObserverTimer)
  }
  listObserverTimer = window.setTimeout(() => {
    injectOfferButtons(config, 'productList')
    listObserverTimer = null
  }, 150)
}

function clearOfferButtons() {
  document.querySelectorAll('[data-offer-button="true"]').forEach((node) => node.remove())
  document.querySelectorAll('[data-offer-hover="true"]').forEach((node) => {
    if (node instanceof HTMLElement) {
      node.removeAttribute('data-offer-hover')
    }
  })
}

function waitForContext(contexts: ContextMap, timeoutMs = 8000): Promise<ContextResult> {
  const initial = detectContext(contexts)
  if (initial) return Promise.resolve(initial)

  return new Promise((resolve) => {
    let settled = false
    const finish = (result: ContextResult) => {
      if (settled) return
      settled = true
      observer.disconnect()
      clearTimeout(timeout)
      resolve(result)
    }
    const check = () => {
      const result = detectContext(contexts)
      if (result) finish(result)
    }
    const observer = new MutationObserver(() => check())
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
    })
    const timeout = window.setTimeout(() => finish(null), timeoutMs)
    check()
  })
}

export function disableOfferMode() {
  offerModeDisabled = true
  clearOfferButtons()
  stopListObserver()
  hideFloatingWidget()
  hideOfferModeBadge()
}

export function enableOfferMode() {
  offerModeDisabled = false
  initializeOfferMode()
}

export function initializeOfferMode() {
  if (offerModeDisabled) return
  getTrainingMap().then(async (map) => {
    if (offerModeDisabled) return
    const domain = window.location.hostname
    const siteConfig = map[domain]
    if (!siteConfig?.contexts) return
    const result = await waitForContext(siteConfig.contexts)
    if (!result || offerModeDisabled) return
    injectOfferButtons(result.config, result.context)
    if (result.context === 'productList') {
      stopListObserver()
      listObserver = new MutationObserver(() => scheduleListInjection(result.config))
      listObserver.observe(document.body, {
        childList: true,
        subtree: true,
      })
    } else {
      stopListObserver()
    }
    showFloatingWidget()
    showOfferModeBadge()
  })
}

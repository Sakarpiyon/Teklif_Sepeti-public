import type { ContextTrainingConfig, SelectorType, TrainingContext } from '../../../shared/types/training'
import { saveContextTraining } from '../../../shared/services/storage/trainingStorage'
import { useTrainingStore } from '../hooks/useTrainingStore'
import { generateSelector } from './selectorGenerator'
import { VisualPicker } from './visualPicker'

let picker: VisualPicker | null = null
let previewButton: HTMLButtonElement | null = null
const selectedElements = new Map<Element, string>()

function markSelected(element: Element) {
  if (!(element instanceof HTMLElement)) return
  if (selectedElements.has(element)) return
  selectedElements.set(element, element.style.outline)
  element.style.outline = '2px solid #22c55e'
  element.style.outlineOffset = '2px'
}

function clearSelections() {
  for (const [element, outline] of selectedElements.entries()) {
    if (element instanceof HTMLElement) {
      element.style.outline = outline
    }
  }
  selectedElements.clear()
}

function removePreviewButton() {
  previewButton?.remove()
  previewButton = null
}

function insertPreviewButton(target: Element) {
  if (!(target instanceof HTMLElement)) return
  removePreviewButton()
  const button = document.createElement('button')
  button.textContent = 'Teklife Ekle (Onizleme)'
  button.setAttribute('data-training-ui', 'true')
  button.style.marginLeft = '8px'
  button.style.padding = '6px 10px'
  button.style.borderRadius = '6px'
  button.style.border = '1px solid #22c55e'
  button.style.background = '#dcfce7'
  button.style.color = '#14532d'
  target.insertAdjacentElement('afterend', button)
  previewButton = button
}

function normalizeListSelector(selector: string): string {
  let normalized = selector
  normalized = normalized.replace(/:nth-child\(\d+\)/g, '')
  normalized = normalized.replace(/:nth-of-type\(\d+\)/g, '')
  normalized = normalized.replace(/\[href=['"][^'"]+['"]\]/g, '')
  normalized = normalized.replace(/\[data-id=['"][^'"]+['"]\]/g, '')
  normalized = normalized.replace(/\[data-product-id=['"][^'"]+['"]\]/g, '')
  normalized = normalized.replace(/\[data-product=['"][^'"]+['"]\]/g, '')
  normalized = normalized.replace(/\[data-sku=['"][^'"]+['"]\]/g, '')
  normalized = normalized.replace(/\[data-[^\]]+\]/g, '')
  normalized = normalized.replace(/\[aria-[^\]]+\]/g, '')
  normalized = normalized.replace(/\[title=['"][^'"]+['"]\]/g, '')
  normalized = normalized.replace(/\s{2,}/g, ' ').trim()
  return normalized
}

function getStepSelectorType(step: string): SelectorType | null {
  if (step === 'selectName') return 'productName'
  if (step === 'selectPrice') return 'price'
  if (step === 'selectImage') return 'productImage'
  return null
}

export function startTrainingFlow(context: TrainingContext) {
  const store = useTrainingStore.getState()
  store.start(context)

  if (!picker) {
    picker = new VisualPicker({
      onSelect: handleSelect,
      onCancel: cancelTrainingFlow,
    })
  }

  picker.start()
}

export function cancelTrainingFlow() {
  picker?.stop()
  removePreviewButton()
  clearSelections()
  useTrainingStore.getState().reset()
}

export async function confirmTrainingInjection() {
  const state = useTrainingStore.getState()
  const { context, selectors, injectionTargetCss } = state

  if (!context || !selectors.productName || !selectors.price || !selectors.productImage || !injectionTargetCss) {
    return
  }

  const config: ContextTrainingConfig = {
    selectors: {
      productName: { css: selectors.productName },
      price: { css: selectors.price },
      productImage: { css: selectors.productImage },
    },
    injection: {
      targetCss: injectionTargetCss,
      position: 'after',
    },
    lastUpdated: Date.now(),
  }

  await saveContextTraining(window.location.hostname, context, config)
  picker?.stop()
  removePreviewButton()
  clearSelections()
  useTrainingStore.getState().complete()
}

export function finishTrainingFlow() {
  picker?.stop()
  removePreviewButton()
  clearSelections()
  useTrainingStore.getState().reset()
}

function handleSelect(element: Element) {
  let selector: string
  try {
    selector = generateSelector(element)
  } catch {
    return
  }

  const state = useTrainingStore.getState()
  const selectorType = getStepSelectorType(state.step)
  const isList = state.context === 'productList'
  const normalized = isList ? normalizeListSelector(selector) : selector

  if (selectorType) {
    state.recordSelector(selectorType, normalized)
    markSelected(element)
    return
  }

  if (state.step === 'selectInjection') {
    state.setInjectionTarget(normalized)
    markSelected(element)
    insertPreviewButton(element)
  }
}

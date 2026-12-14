import type { ContextTrainingConfig, TrainingContext } from '../../../shared/types/training'
import type { CartItem } from '../../../shared/types/cart'
import { useCartStore } from '../../cartWidget/hooks/useCartStore'
import { showOfferToast } from './offerToast'

type ScrapedProduct = {
  context: TrainingContext
  name: string | null
  price: string | null
  imageUrl: string | null
}

function isVisible(element: Element): boolean {
  if (!(element instanceof HTMLElement)) return true
  const style = window.getComputedStyle(element)
  return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0'
}

function extractText(element: Element | null): string | null {
  if (!element) return null
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    return element.value.trim()
  }
  if (element instanceof HTMLElement) {
    const clone = element.cloneNode(true) as HTMLElement
    clone.querySelectorAll('[data-offer-button="true"], [data-offer-hover="true"]').forEach((node) => node.remove())
    let text = clone.innerText.trim()
    if (text) {
      text = text.replace(/\+?\s*Teklife Ekle/gi, '').trim()
      if (text) return text
    }
  }
  return element.textContent?.trim() ?? null
}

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

function parseSrcset(value: string | null): string | null {
  if (!value) return null
  const first = value.split(',')[0]?.trim()
  if (!first) return null
  return first.split(' ')[0] ?? null
}

function extractImageUrl(element: Element | null): string | null {
  if (!element) return null
  if (element instanceof HTMLImageElement) {
    return element.currentSrc || element.src
  }

  const directSrc = element.getAttribute('src')
  if (directSrc) return directSrc

  const dataSrc = element.getAttribute('data-src')
    || element.getAttribute('data-original')
    || element.getAttribute('data-lazy')
    || element.getAttribute('data-image')
  if (dataSrc) return dataSrc

  const dataSrcset = parseSrcset(element.getAttribute('data-srcset'))
  if (dataSrcset) return dataSrcset

  const srcset = parseSrcset(element.getAttribute('srcset'))
  if (srcset) return srcset

  const img = element.querySelector('img')
  if (img) {
    return extractImageUrl(img)
  }

  const source = element.querySelector('source')
  if (source) {
    const sourceSrcset = parseSrcset(source.getAttribute('srcset'))
    if (sourceSrcset) return sourceSrcset
  }

  if (element instanceof HTMLElement) {
    const background = window.getComputedStyle(element).backgroundImage
    const match = background.match(/url\(["']?(.*?)["']?\)/i)
    if (match && match[1]) return match[1]
  }
  return null
}

function extractImageName(element: Element | null): string | null {
  if (!element) return null
  if (element instanceof HTMLImageElement) {
    return element.getAttribute('alt') || element.getAttribute('title')
  }
  const img = element.querySelector('img')
  if (img) {
    return img.getAttribute('alt') || img.getAttribute('title')
  }
  return element.getAttribute('title')
}

function normalizeForMatch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function normalizeNameText(text: string): string {
  let value = text.replace(/\s+/g, ' ').trim()
  if (value.includes('\n')) {
    value = value.split('\n')[0]?.trim() || value
  }
  value = value.replace(/\+?\s*Teklife Ekle/gi, '').trim()
  if (value.length > 120) {
    const sentence = value.split('. ')[0]?.trim()
    if (sentence) value = sentence
  }
  if (value.length > 120) {
    value = value.slice(0, 120).trim()
  }
  const lowered = normalizeForMatch(value)
  if (['urunu incele', 'incele', 'detay', 'detaylar', 'sepete ekle'].includes(lowered)) {
    return ''
  }
  if (lowered.includes('urunu incele')) {
    return ''
  }
  return value
}

function pickBestName(candidates: Element[]): Element | null {
  if (candidates.length === 0) return null
  let best: Element | null = null
  let bestScore = -1
  candidates.forEach((candidate) => {
    const raw = extractText(candidate) ?? ''
    let text = normalizeNameText(raw)
    if (!text && candidate instanceof HTMLElement) {
      const title = candidate.getAttribute('title')?.trim()
      if (title) text = normalizeNameText(title)
    }
    if (!text) return
    if (!/[a-z]/.test(normalizeForMatch(text))) return
    const words = text.split(' ').filter(Boolean).length
    const length = text.length
    if (length < 3) return
    if (length > 140) return
    const lengthScore = Math.max(0, 140 - length)
    const wordPenalty = words > 14 ? (words - 14) * 10 : 0
    const score = lengthScore - wordPenalty
    if (score > bestScore) {
      bestScore = score
      best = candidate
    }
  })
  return best
}

function pickBestMatch(candidates: Element[], predicate?: (text: string) => boolean): Element | null {
  if (candidates.length === 0) return null
  let best: Element | null = null
  let bestScore = 0
  candidates.forEach((candidate) => {
    const text = extractText(candidate) ?? ''
    if (predicate && !predicate(text)) return
    const score = text.length
    if (score > bestScore) {
      bestScore = score
      best = candidate
    }
  })
  return best
}

function collectNodes(selector: string): Element[] {
  try {
    const nodes = Array.from(document.querySelectorAll(selector)).filter(isVisible)
    if (nodes.length > 0) return nodes
    const relaxed = relaxSelector(selector)
    if (relaxed && relaxed != selector) {
      return Array.from(document.querySelectorAll(relaxed)).filter(isVisible)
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

function parsePrice(raw: string | null): number {
  if (!raw) return 0
  const normalized = raw.replace(/[^0-9,\.]/g, '').replace(/\.(?=.*\.)/g, '')
  const hasComma = normalized.includes(',')
  const value = hasComma ? normalized.replace(/\./g, '').replace(',', '.') : normalized
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function generateId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `item-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function scrapeAndLog(
  config: ContextTrainingConfig,
  context: TrainingContext,
  target: Element
) {
  const nameNodes = collectNodes(config.selectors.productName.css)
  const priceNodes = collectNodes(config.selectors.price.css)
  const imageNodes = collectNodes(config.selectors.productImage.css)
  const root = context === 'productList' ? findCardRoot(target, nameNodes, priceNodes, imageNodes) : document

  const nameCandidates = nameNodes.filter((node) => root.contains(node))
  const priceCandidates = priceNodes.filter((node) => root.contains(node))
  const imageCandidates = imageNodes.filter((node) => root.contains(node))

  const nameElement = pickBestName(nameCandidates)
  const priceElement = pickBestMatch(priceCandidates, (text) => /\d/.test(text))
  const imageElement = imageCandidates[0] ?? null

  const nameRaw = extractText(nameElement)
  const imageName = extractImageName(imageElement)
  const data: ScrapedProduct = {
    context,
    name: nameRaw ? normalizeNameText(nameRaw) : (imageName ? normalizeNameText(imageName) : null),
    price: extractText(priceElement),
    imageUrl: extractImageUrl(imageElement),
  }

  const item: CartItem = {
    id: generateId(),
    name: data.name ?? 'Urun',
    unitPrice: parsePrice(data.price),
    quantity: 1,
    unit: 'Adet',
    discountRate: null,
    vatRate: 20,
    imageUrl: data.imageUrl,
    rawPrice: data.price,
  }

  const store = useCartStore.getState()
  store.addItem(item)
  const label = item.name && item.name !== 'Urun' ? `${item.name} urunu teklif sepetine eklendi.` : 'Urun teklif sepetine eklendi.'
  showOfferToast(label)
}

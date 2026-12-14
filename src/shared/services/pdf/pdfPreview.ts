import type { PdfPayload } from '../../types/pdf'
import { savePdfPayload } from '../storage/pdfStorage'

function generateId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `pdf-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export async function openPdfPreview(payload: PdfPayload): Promise<void> {
  const id = generateId()
  await savePdfPayload(id, payload)
  const url = chrome.runtime.getURL(`src/pages/pdf/index.html?id=${encodeURIComponent(id)}`)
  await new Promise<void>((resolve, reject) => {
    chrome.runtime.sendMessage({ type: 'OPEN_PDF_PREVIEW', url }, (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error('PDF sayfasi acilamadi.'))
        return
      }
      if (result?.ok === false) {
        reject(new Error('PDF sayfasi acilamadi.'))
        return
      }
      resolve()
    })
  })
}

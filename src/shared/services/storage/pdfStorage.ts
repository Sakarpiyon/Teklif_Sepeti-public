import type { PdfPayload } from '../../types/pdf'

const PREFIX = 'pdf_payload_'

export async function savePdfPayload(id: string, payload: PdfPayload): Promise<void> {
  await chrome.storage.local.set({ [`${PREFIX}${id}`]: payload })
}

export async function getPdfPayload(id: string): Promise<PdfPayload | null> {
  const result = await chrome.storage.local.get(`${PREFIX}${id}`)
  return (result[`${PREFIX}${id}`] as PdfPayload) ?? null
}

export async function clearPdfPayload(id: string): Promise<void> {
  await chrome.storage.local.remove(`${PREFIX}${id}`)
}

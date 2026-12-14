import { getTemplateBuffer, getTemplateName, getTemplateUpdatedAt } from '../../shared/services/storage/templateStorage'
import { getLogoRecord } from '../../shared/services/storage/logoStorage'

function base64ToDataUrl(base64: string) {
  return `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64}`
}

export function registerBackgroundListeners() {
  chrome.runtime.onInstalled.addListener(() => {})

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'DOWNLOAD_EXCEL') {
      const filename = message.filename as string
      const base64 = message.base64 as string
      const url = base64ToDataUrl(base64)

      chrome.downloads
        .download({
          url,
          filename,
          saveAs: true,
        })
        .then(() => sendResponse({ ok: true }))
        .catch((error) => sendResponse({ ok: false, error: String(error) }))

      return true
    }

    if (message?.type === 'GET_TEMPLATE') {
      Promise.all([getTemplateBuffer(), getTemplateName(), getTemplateUpdatedAt()])
        .then(([buffer, name, updatedAt]) => {
          if (!buffer) {
            sendResponse({ ok: true, buffer: null })
            return
          }
          sendResponse({ ok: true, buffer, name, updatedAt })
        })
        .catch((error) => sendResponse({ ok: false, error: String(error) }))
      return true
    }

    if (message?.type === 'GET_LOGO') {
      getLogoRecord()
        .then((record) => {
          if (!record) {
            sendResponse({ ok: true, record: null })
            return
          }
          sendResponse({ ok: true, record })
        })
        .catch((error) => sendResponse({ ok: false, error: String(error) }))
      return true
    }

    if (message?.type === 'OPEN_PDF_PREVIEW') {
      const url = message.url as string
      chrome.tabs
        .create({ url })
        .then(() => sendResponse({ ok: true }))
        .catch((error) => sendResponse({ ok: false, error: String(error) }))
      return true
    }

    return false
  })
}

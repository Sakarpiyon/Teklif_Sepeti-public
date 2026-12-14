import { getTrainingMap } from '../../shared/services/storage/trainingStorage'
import { getExtensionMode, setExtensionMode, type ExtensionMode } from '../../shared/services/storage/settingsStorage'
import { detectContext } from '../../features/offerMode/logic/contextDetector'
import { disableOfferMode, enableOfferMode, initializeOfferMode } from '../../features/offerMode/logic/offerModeCore'
import { startTrainingFlow } from '../../features/training/logic/trainingController'
import { showTrainingBar } from '../../features/training/logic/trainingInjector'
import type { TrainingContext } from '../../shared/types/training'

async function initializeByMode() {
  const mode = await getExtensionMode()
  if (mode === 'offer') {
    initializeOfferMode()
    return
  }
  disableOfferMode()
}

initializeByMode()

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return
  const modeChange = changes.extension_mode
  if (!modeChange) return
  const next = modeChange.newValue as ExtensionMode
  if (next === 'offer') {
    enableOfferMode()
  } else {
    disableOfferMode()
  }
})


async function checkOfferModeStatus() {
  const map = await getTrainingMap()
  const domain = window.location.hostname
  const siteConfig = map[domain]
  if (!siteConfig?.contexts) {
    return { status: 'no_training' as const }
  }
  const result = detectContext(siteConfig.contexts)
  if (!result) {
    return { status: 'no_context' as const }
  }
  return { status: 'ok' as const, context: result.context }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'TRAINING_START') {
    const context = message.context as TrainingContext
    disableOfferMode()
    showTrainingBar()
    startTrainingFlow(context)
    return
  }

  if (message?.type === 'OFFER_MODE_REFRESH') {
    enableOfferMode()
    sendResponse({ ok: true })
    return
  }

  if (message?.type === 'MODE_UPDATE') {
    const mode = message.mode as ExtensionMode
    setExtensionMode(mode).finally(() => {
      if (mode === 'offer') {
        enableOfferMode()
      } else {
        disableOfferMode()
      }
      sendResponse({ ok: true })
    })
    return true
  }

  if (message?.type === 'OFFER_MODE_CHECK') {
    checkOfferModeStatus()
      .then((result) => sendResponse(result))
      .catch(() => sendResponse({ status: 'error' as const }))
    return true
  }
})

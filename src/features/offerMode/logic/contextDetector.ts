import type { ContextTrainingConfig, TrainingContext } from '../../../shared/types/training'

const CONTEXT_PRIORITY: TrainingContext[] = ['productDetail', 'productList']

type ContextConfig = {
  context: TrainingContext
  config: ContextTrainingConfig
}

export function detectContext(
  contexts: Partial<Record<TrainingContext, ContextTrainingConfig>>
): ContextConfig | null {
  for (const context of CONTEXT_PRIORITY) {
    const config = contexts[context]
    if (!config) continue
    try {
      const matches = document.querySelectorAll(config.injection.targetCss)
      if (matches.length > 0) {
        return { context, config }
      }
    } catch {
      return null
    }
  }
  return null
}

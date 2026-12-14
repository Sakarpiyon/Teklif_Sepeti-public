import type { ContextTrainingConfig, SiteTrainingMap, TrainingContext } from '../../types/training'
import { getStorageValue, setStorageValue } from './chromeStorageAdapter'

const STORAGE_KEY = 'training_map'

export async function getTrainingMap(): Promise<SiteTrainingMap> {
  return (await getStorageValue<SiteTrainingMap>(STORAGE_KEY)) ?? {}
}

export async function saveTrainingMap(map: SiteTrainingMap): Promise<void> {
  await setStorageValue(STORAGE_KEY, map)
}

export async function saveContextTraining(
  domain: string,
  context: TrainingContext,
  config: ContextTrainingConfig
): Promise<void> {
  const map = await getTrainingMap()
  const existing = map[domain] ?? { contexts: {} }
  const next = {
    ...existing,
    contexts: {
      ...existing.contexts,
      [context]: config,
    },
  }
  await saveTrainingMap({
    ...map,
    [domain]: next,
  })
}

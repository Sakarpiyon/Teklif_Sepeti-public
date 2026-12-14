import { create } from 'zustand'
import type { SelectorType, TrainingContext } from '../../../shared/types/training'

type TrainingStep =
  | 'idle'
  | 'selectName'
  | 'selectPrice'
  | 'selectImage'
  | 'selectInjection'
  | 'confirmInjection'
  | 'completed'

type TrainingState = {
  active: boolean
  context: TrainingContext | null
  step: TrainingStep
  selectors: Partial<Record<SelectorType, string>>
  injectionTargetCss: string | null
  start: (context: TrainingContext) => void
  setStep: (step: TrainingStep) => void
  recordSelector: (type: SelectorType, css: string) => void
  setInjectionTarget: (css: string) => void
  complete: () => void
  reset: () => void
}

export const useTrainingStore = create<TrainingState>((set) => ({
  active: false,
  context: null,
  step: 'idle',
  selectors: {},
  injectionTargetCss: null,
  start: (context) =>
    set({
      active: true,
      context,
      step: 'selectName',
      selectors: {},
      injectionTargetCss: null,
    }),
  setStep: (step) => set({ step }),
  recordSelector: (type, css) =>
    set((state) => {
      const selectors = { ...state.selectors, [type]: css }
      let step = state.step
      if (type === 'productName') step = 'selectPrice'
      if (type === 'price') step = 'selectImage'
      if (type === 'productImage') step = 'selectInjection'
      return { selectors, step }
    }),
  setInjectionTarget: (css) => set({ injectionTargetCss: css, step: 'confirmInjection' }),
  complete: () => set({ step: 'completed' }),
  reset: () =>
    set({
      active: false,
      context: null,
      step: 'idle',
      selectors: {},
      injectionTargetCss: null,
    }),
}))

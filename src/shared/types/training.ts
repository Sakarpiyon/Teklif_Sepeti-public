export type SelectorType = 'productName' | 'productImage' | 'price'

export type SelectorConfig = {
  css: string
}

export type InjectionConfig = {
  targetCss: string
  position: 'before' | 'after' | 'append' | 'prepend'
}

export type ContextTrainingConfig = {
  selectors: Record<SelectorType, SelectorConfig>
  injection: InjectionConfig
  lastUpdated: number
}

export type TrainingContext = 'productDetail' | 'productList'

export type SiteTrainingMap = {
  [domain: string]: {
    contexts: Partial<Record<TrainingContext, ContextTrainingConfig>>
  }
}

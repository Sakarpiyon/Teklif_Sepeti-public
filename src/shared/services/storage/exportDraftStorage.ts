import { getStorageValue, setStorageValue } from './chromeStorageAdapter'

type ExportDraft = {
  customerInfo: string
  preparedBy: string
  offerDate: string
  offerTime: string
  offerNo: string
  offerSeries: string
  currency: string
  deliveryDate: string
  validity: string
  payment: string
  shipping: string
  vatRate: number
  discountRate: string
  offerTerms: string
  includeImages: boolean
}

const EXPORT_DRAFT_KEY = 'export_draft'

export async function getExportDraft(): Promise<ExportDraft | null> {
  const value = await getStorageValue<ExportDraft>(EXPORT_DRAFT_KEY)
  return value ?? null
}

export async function setExportDraft(value: ExportDraft): Promise<void> {
  await setStorageValue(EXPORT_DRAFT_KEY, value)
}

export async function clearExportDraft(): Promise<void> {
  await setStorageValue(EXPORT_DRAFT_KEY, null)
}

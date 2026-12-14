import { getStorageValue, setStorageValue } from './chromeStorageAdapter'

const DATA_START_CELL_KEY = 'data_start_cell'
const PREPARED_BY_KEY = 'prepared_by'
const PREPARED_BY_OPTIONS_KEY = 'prepared_by_options'
const COMPANY_INFO_KEY = 'company_info'
const OFFER_TERMS_KEY = 'offer_terms'
const OFFER_SERIES_KEY = 'offer_series'

const EXTENSION_MODE_KEY = 'extension_mode'

export async function getDataStartCell(): Promise<string> {
  const value = await getStorageValue<string>(DATA_START_CELL_KEY)
  return value ?? 'A9'
}

export async function setDataStartCell(value: string): Promise<void> {
  await setStorageValue(DATA_START_CELL_KEY, value)
}

export async function getPreparedBy(): Promise<string> {
  const value = await getStorageValue<string>(PREPARED_BY_KEY)
  return value ?? ''
}

export async function setPreparedBy(value: string): Promise<void> {
  await setStorageValue(PREPARED_BY_KEY, value)
}

export type ExtensionMode = 'offer' | 'training' | 'idle'

export async function getExtensionMode(): Promise<ExtensionMode> {
  const value = await getStorageValue<ExtensionMode>(EXTENSION_MODE_KEY)
  return value ?? 'offer'
}

export async function setExtensionMode(value: ExtensionMode): Promise<void> {
  await setStorageValue(EXTENSION_MODE_KEY, value)
}



export async function getCompanyInfo(): Promise<string> {
  const value = await getStorageValue<string>(COMPANY_INFO_KEY)
  return value ?? ''
}

export async function setCompanyInfo(value: string): Promise<void> {
  await setStorageValue(COMPANY_INFO_KEY, value)
}

export async function getOfferTerms(): Promise<string> {
  const value = await getStorageValue<string>(OFFER_TERMS_KEY)
  return value ?? ''
}

export async function setOfferTerms(value: string): Promise<void> {
  await setStorageValue(OFFER_TERMS_KEY, value)
}



export async function getPreparedByOptions(): Promise<string[]> {
  const value = await getStorageValue<string[]>(PREPARED_BY_OPTIONS_KEY)
  return value ?? []
}

export async function setPreparedByOptions(value: string[]): Promise<void> {
  await setStorageValue(PREPARED_BY_OPTIONS_KEY, value)
}


export async function getOfferSeries(): Promise<string> {
  const value = await getStorageValue<string>(OFFER_SERIES_KEY)
  return value ?? ''
}

export async function setOfferSeries(value: string): Promise<void> {
  await setStorageValue(OFFER_SERIES_KEY, value)
}

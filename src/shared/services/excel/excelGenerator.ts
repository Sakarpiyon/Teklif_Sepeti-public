import type { CartItem } from '../../types/cart'
import templateUrl from '../../../assets/template.xlsx?url'

type ExcelHeader = {
  customerInfo: string
  preparedBy?: string
  offerNo: string
  offerDate: string
  currency: string
  deliveryDate?: string
  payment?: string
  shipping?: string
  validity?: string
  includeImages: boolean
  vatRate: number
  discountRate?: number | null
  offerTerms?: string
}

type ExcelRow = {
  name: string
  unitPrice: number
  quantity: number
  unit: string
  imageUrl?: string | null
  discountRate?: number | null
  vatRate?: number | null
}

type TemplateResponse = {
  ok: boolean
  buffer?: ArrayBuffer | null
}

function normalizeSheetName(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toLowerCase()
}

function findWorksheet(workbook: { worksheets: { name: string }[]; getWorksheet: (name: string) => any }, name: string) {
  const direct = workbook.getWorksheet(name)
  if (direct) return direct
  const target = normalizeSheetName(name)
  return workbook.worksheets.find((sheet) => normalizeSheetName(sheet.name) === target)
}

function buildRows(items: CartItem[], header: ExcelHeader): ExcelRow[] {
  return items.map((item) => ({
    name: item.name,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
    unit: item.unit ?? 'Adet',
    imageUrl: item.imageUrl ?? null,
    discountRate: item.discountRate ?? header.discountRate ?? null,
    vatRate: item.vatRate ?? header.vatRate,
  }))
}

async function requestTemplateBuffer(): Promise<ArrayBuffer | null> {
  return new Promise((resolve) => {
    if (!chrome?.runtime?.sendMessage) {
      resolve(null)
      return
    }
    chrome.runtime.sendMessage({ type: 'GET_TEMPLATE' }, (response: TemplateResponse) => {
      if (chrome.runtime.lastError || !response?.ok) {
        resolve(null)
        return
      }
      resolve(response.buffer ?? null)
    })
  })
}

async function loadTemplateBuffer(): Promise<ArrayBuffer> {
  const custom = await requestTemplateBuffer()
  if (custom) return custom

  const resolvedPath = templateUrl.startsWith('/') ? templateUrl.slice(1) : templateUrl
  const resolvedUrl = chrome.runtime.getURL(resolvedPath)
  const response = await fetch(resolvedUrl)
  if (!response.ok) {
    throw new Error('Template load failed')
  }
  return response.arrayBuffer()
}

function formatDateForCell(value?: string): string {
  if (!value) return ''
  const parts = value.split('-')
  if (parts.length !== 3) return value
  const [year, month, day] = parts
  if (!year || !month || !day) return value
  return `${day}.${month}.${year}`
}

function setCustomerLines(sheet: { getCell: (cell: string) => { value: string | number | null } }, value: string) {
  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0)
  const normalized = lines.length > 4 ? [...lines.slice(0, 3), lines.slice(3).join(' ')] : lines
  const targets = ['D5', 'D6', 'D7', 'D8']
  targets.forEach((cell, index) => {
    sheet.getCell(cell).value = normalized[index] ?? ''
  })
}

function setOfferTerms(sheet: { getCell: (cell: string) => { value: string | number | null } }, value?: string) {
  if (!value) return
  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0)
  const targets = ['C51', 'C52', 'C53', 'C54', 'C55', 'C56']
  targets.forEach((cell, index) => {
    sheet.getCell(cell).value = lines[index] ?? ''
  })
}

export async function generateExcel(header: ExcelHeader, items: CartItem[]): Promise<ArrayBuffer> {
  const rows = buildRows(items, header)
  const ExcelJSImport = await import('exceljs')
  const workbook = new ExcelJSImport.Workbook()

  const templateBuffer = await loadTemplateBuffer()
  await workbook.xlsx.load(templateBuffer)

  const sheet = findWorksheet(workbook, 'Sayfa1') ?? workbook.worksheets[0]
  if (!sheet) {
    throw new Error('Sablon icinde uygun sayfa bulunamadi.')
  }

  setCustomerLines(sheet, header.customerInfo)
  sheet.getCell('F10').value = header.offerNo
  sheet.getCell('E11').value = formatDateForCell(header.offerDate)
  sheet.getCell('E13').value = header.currency
  sheet.getCell('L11').value = formatDateForCell(header.deliveryDate)
  sheet.getCell('L12').value = header.payment ?? ''
  sheet.getCell('L13').value = header.shipping ?? ''
  sheet.getCell('L14').value = header.preparedBy ?? ''
  sheet.getCell('E12').value = header.validity ?? ''
  setOfferTerms(sheet, header.offerTerms)

  const startRow = 19
  rows.forEach((row, index) => {
    const rowIndex = startRow + index
    sheet.getCell(`C${rowIndex}`).value = row.name
    sheet.getCell(`J${rowIndex}`).value = row.quantity
    sheet.getCell(`K${rowIndex}`).value = row.unit
    sheet.getCell(`L${rowIndex}`).value = row.unitPrice
    sheet.getCell(`P${rowIndex}`).value = row.vatRate ?? header.vatRate
    if (row.discountRate !== null && row.discountRate !== undefined) {
      sheet.getCell(`N${rowIndex}`).value = row.discountRate
    }
  })

  const buffer = await workbook.xlsx.writeBuffer()
  return buffer as ArrayBuffer
}

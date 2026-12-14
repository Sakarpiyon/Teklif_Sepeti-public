export type PdfHeader = {
  customerInfo: string
  companyInfo?: string
  preparedBy?: string
  offerNo: string
  offerDate: string
  currency: string
  deliveryDate?: string
  validity?: string
  payment?: string
  shipping?: string
  vatRate: number
  discountRate?: number | null
  offerTerms?: string
}

export type PdfItem = {
  name: string
  quantity: number
  unit: string
  unitPrice: number
  discountRate?: number | null
  vatRate?: number
}

export type PdfPayload = {
  header: PdfHeader
  items: PdfItem[]
}

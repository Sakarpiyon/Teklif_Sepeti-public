export type CartItem = {
  id: string
  name: string
  unitPrice: number
  discountRate?: number | null
  vatRate?: number
  quantity: number
  unit?: string
  imageUrl?: string | null
  rawPrice?: string | null
}

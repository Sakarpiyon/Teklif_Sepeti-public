import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem } from '../../../shared/types/cart'
import { chromeJsonStorage } from '../../../shared/services/storage/zustandChromeStorage'

function normalizeName(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase()
}

function isSameItem(a: CartItem, b: CartItem): boolean {
  const nameA = normalizeName(a.name)
  const nameB = normalizeName(b.name)
  if (!nameA || !nameB) return false
  const discountA = a.discountRate ?? null
  const discountB = b.discountRate ?? null
  const vatA = a.vatRate ?? 20
  const vatB = b.vatRate ?? 20
  return nameA === nameB && a.unitPrice === b.unitPrice && discountA === discountB && vatA === vatB
}

type CartState = {
  items: CartItem[]
  addItem: (item: CartItem) => void
  updateQuantity: (id: string, quantity: number) => void
  updateUnit: (id: string, unit: string) => void
  updateUnitPrice: (id: string, unitPrice: number) => void
  updateDiscountRate: (id: string, rate: number | null) => void
  updateVatRate: (id: string, rate: number) => void
  reorderItem: (dragId: string, targetId: string) => void
  removeItem: (id: string) => void
  clear: () => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const existingIndex = state.items.findIndex((existing) => isSameItem(existing, item))
          if (existingIndex >= 0) {
            const existing = state.items[existingIndex]
            const updated = {
              ...existing,
              quantity: existing.quantity + item.quantity,
              unit: existing.unit ?? item.unit,
              imageUrl: existing.imageUrl ?? item.imageUrl,
              rawPrice: existing.rawPrice ?? item.rawPrice,
              discountRate: existing.discountRate ?? item.discountRate ?? null,
              vatRate: existing.vatRate ?? item.vatRate ?? 20,
            }
            return {
              items: state.items.map((value, index) => (index === existingIndex ? updated : value)),
            }
          }
          return {
            items: [
              ...state.items,
              {
                ...item,
                unit: item.unit ?? 'Adet',
                discountRate: item.discountRate ?? null,
                vatRate: item.vatRate ?? 20,
              },
            ],
          }
        }),
      updateQuantity: (id, quantity) => {
        const normalized = Number.isFinite(quantity) ? Math.max(0.01, Math.round(quantity * 100) / 100) : 1
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, quantity: normalized } : item
          ),
        }))
      },

      updateUnit: (id, unit) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, unit } : item
          ),
        })),
      updateUnitPrice: (id, unitPrice) => {
        const normalized = Number.isFinite(unitPrice) ? Math.max(0, Math.round(unitPrice * 100) / 100) : 0
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, unitPrice: normalized } : item
          ),
        }))
      },
      updateDiscountRate: (id, rate) => {
        const normalized = rate === null ? null : Math.min(99, Math.max(1, Math.round(rate)))
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, discountRate: normalized } : item
          ),
        }))
      },
      updateVatRate: (id, rate) => {
        const normalized = Number.isFinite(rate) ? rate : 20
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, vatRate: normalized } : item
          ),
        }))
      },
      reorderItem: (dragId, targetId) =>
        set((state) => {
          if (dragId === targetId) return state
          const current = [...state.items]
          const fromIndex = current.findIndex((item) => item.id === dragId)
          const toIndex = current.findIndex((item) => item.id === targetId)
          if (fromIndex < 0 || toIndex < 0) return state
          const [moved] = current.splice(fromIndex, 1)
          current.splice(toIndex, 0, moved)
          return { items: current }
        }),
      removeItem: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: 'cart_items',
      storage: chromeJsonStorage,
      partialize: (state) => ({ items: state.items }),
    }
  )
)

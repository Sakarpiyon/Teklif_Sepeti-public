import './cartPanel.css'
import { useState } from 'react'
import { clearExportDraft } from '../../../shared/services/storage/exportDraftStorage'
import { useCartStore } from '../hooks/useCartStore'

const unitOptions = ['Adet', 'Kilo (Kg)', 'Gram (gr)', 'Metre', 'Santim (cm)', 'M2', 'M3', 'Inch', 'Koli', 'Paket']

const vatOptions = [0, 1, 10, 20]

type CartPanelProps = {
  isOpen: boolean
  onClose: () => void
  onOpenExport: () => void
}

export function CartPanel({ isOpen, onClose, onOpenExport }: CartPanelProps) {
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({})
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [clearConfirm, setClearConfirm] = useState(false)
  const itemsRaw = useCartStore((state) => state.items)
  const items = Array.isArray(itemsRaw) ? itemsRaw : []
  const removeItem = useCartStore((state) => state.removeItem)
  const updateQuantity = useCartStore((state) => state.updateQuantity)
  const updateUnit = useCartStore((state) => state.updateUnit)
  const updateUnitPrice = useCartStore((state) => state.updateUnitPrice)
  const updateDiscountRate = useCartStore((state) => state.updateDiscountRate)
  const updateVatRate = useCartStore((state) => state.updateVatRate)
  const reorderItem = useCartStore((state) => state.reorderItem)
  const clear = useCartStore((state) => state.clear)

  const handleClear = () => {
    if (items.length === 0) return
    setClearConfirm(true)
  }

  if (!isOpen) return null

  return (
    <div className="cart-panel" role="dialog" aria-label="Teklif Sepeti">
      <div className="cart-panel__header">
        <div>Teklif Sepeti</div>
        <button className="cart-panel__close" type="button" onClick={onClose}>
          Kapat
        </button>
      </div>
      <div className="cart-panel__list">
        {items.length === 0 ? (
          <div className="cart-panel__empty">
            <div className="cart-panel__empty-icon">(\_/)</div>
            <div>Sepetiniz bos.</div>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="cart-panel__item">
              <div
                className="cart-panel__thumb"
                draggable
                onDragStart={() => setDraggingId(item.id)}
                onDragEnd={() => setDraggingId(null)}
                onDragOver={(event) => {
                  event.preventDefault()
                }}
                onDrop={() => {
                  if (draggingId) {
                    reorderItem(draggingId, item.id)
                  }
                }}
              >
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} />
                ) : (
                  <div className="cart-panel__placeholder">Gorsel yok</div>
                )}
              </div>
              <div className="cart-panel__info">
                <div className="cart-panel__name">{item.name}</div>
                <div className="cart-panel__meta">
                  <label className="cart-panel__field">
                    <span>Birim Fiyat</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={priceInputs[item.id] ?? (Number.isFinite(item.unitPrice) ? item.unitPrice.toString().replace('.', ',') : '0')}
                      onChange={(event) => {
                        const raw = event.target.value
                        if (!/^\d*[.,]?\d*$/.test(raw)) return
                        setPriceInputs((prev) => ({ ...prev, [item.id]: raw }))
                      }}
                      onBlur={() => {
                        const raw = priceInputs[item.id] ?? ''
                        const normalized = raw.replace(',', '.')
                        const parsed = Number.parseFloat(normalized)
                        updateUnitPrice(item.id, Number.isFinite(parsed) ? parsed : item.unitPrice)
                        setPriceInputs((prev) => {
                          const next = { ...prev }
                          delete next[item.id]
                          return next
                        })
                      }}
                    />
                  </label>
                  <label className="cart-panel__field">
                    <span>Indirim %</span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      placeholder="-"
                      value={item.discountRate ?? ''}
                      onChange={(event) => {
                        const value = event.target.value
                        if (value === '') {
                          updateDiscountRate(item.id, null)
                          return
                        }
                        const parsed = Number.parseInt(value, 10)
                        if (!Number.isFinite(parsed)) return
                        if (parsed < 1 || parsed > 99) return
                        updateDiscountRate(item.id, parsed)
                      }}
                    />
                  </label>
                  <label className="cart-panel__field">
                    <span>KDV %</span>
                    <select
                      value={item.vatRate ?? 20}
                      onChange={(event) => updateVatRate(item.id, Number(event.target.value))}
                    >
                      {vatOptions.map((rate) => (
                        <option key={rate} value={rate}>
                          {rate}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="cart-panel__quantity">
                  <button
                    type="button"
                    className="cart-panel__qty-btn"
                    onClick={() => updateQuantity(item.id, Math.max(0.01, item.quantity - 1))}
                  >
                    -
                  </button>
                  <input
                    type="number"
                    className="cart-panel__qty-input"
                    min={0.01}
                    step={0.01}
                    value={Number.isFinite(item.quantity) ? item.quantity.toFixed(2) : '0.00'}
                    onChange={(event) => {
                      const value = event.target.value.replace(',', '.')
                      if (value === '') return
                      const parsed = Number.parseFloat(value)
                      if (!Number.isFinite(parsed)) return
                      updateQuantity(item.id, parsed)
                    }}
                    onBlur={(event) => {
                      const value = event.target.value.replace(',', '.')
                      const parsed = Number.parseFloat(value)
                      updateQuantity(item.id, Number.isFinite(parsed) ? parsed : 1)
                    }}
                  />
                  <button
                    type="button"
                    className="cart-panel__qty-btn"
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  >
                    +
                  </button>
                  <select
                    className="cart-panel__unit"
                    value={item.unit ?? 'Adet'}
                    onChange={(event) => updateUnit(item.id, event.target.value)}
                  >
                    {unitOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="cart-panel__remove" onClick={() => removeItem(item.id)}>
                    Sil
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      {clearConfirm && (
        <div className="cart-panel__confirm" role="dialog" aria-modal="true">
          <div className="cart-panel__confirm-card">
            <div className="cart-panel__confirm-title">Sepeti Temizle</div>
            <p>Sepeti temizlemek istiyor musunuz?</p>
            <div className="cart-panel__confirm-actions">
              <button
                type="button"
                onClick={() => {
                  setClearConfirm(false)
                  clear()
                  void clearExportDraft()
                }}
              >
                Evet, temizle
              </button>
              <button type="button" className="secondary" onClick={() => setClearConfirm(false)}>
                Hayir
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="cart-panel__footer">
        <button type="button" className="cart-panel__clear" onClick={handleClear} disabled={items.length === 0}>
          Sepeti Temizle
        </button>
        <button type="button" className="cart-panel__export" onClick={onOpenExport} disabled={items.length === 0}>
          Teklif Olustur
        </button>
      </div>
    </div>
  )
}

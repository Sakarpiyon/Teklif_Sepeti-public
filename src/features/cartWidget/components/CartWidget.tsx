import './cartWidget.css'
import { useCartStore } from '../hooks/useCartStore'

export function CartWidget() {
  const itemsRaw = useCartStore((state) => state.items)
  const items = Array.isArray(itemsRaw) ? itemsRaw : []

  return (
    <section className="cart-widget">
      <div className="cart-widget__row">
        <span className="cart-widget__label">Sepet</span>
        <span className="cart-widget__count">{items.length} urun</span>
      </div>
    </section>
  )
}

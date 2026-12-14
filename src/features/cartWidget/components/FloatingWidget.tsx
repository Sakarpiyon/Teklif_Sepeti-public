import './floatingWidget.css'
import { useCartStore } from '../hooks/useCartStore'

type FloatingWidgetProps = {
  onToggle: () => void
}

export function FloatingWidget({ onToggle }: FloatingWidgetProps) {
  const itemsRaw = useCartStore((state) => state.items)
  const count = Array.isArray(itemsRaw) ? itemsRaw.length : 0

  return (
    <button className="floating-widget" type="button" onClick={onToggle}>
      Teklif Sepeti ({count})
    </button>
  )
}

import { useState } from 'react'
import { CartPanel } from './CartPanel'
import { ExcelExportModal } from './ExcelExportModal'
import { FloatingWidget } from './FloatingWidget'
import { ErrorBoundary } from '../../../shared/components/ErrorBoundary'

export function CartOverlay() {
  const [isOpen, setIsOpen] = useState(false)
  const [showExport, setShowExport] = useState(false)

  return (
    <>
      {isOpen && (
        <div
          className="cart-panel__overlay"
          onClick={() => setIsOpen(false)}
          data-offer-ui="true"
        />
      )}
      <ErrorBoundary label="CartPanel">
        <CartPanel
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          onOpenExport={() => setShowExport(true)}
        />
      </ErrorBoundary>
      <ErrorBoundary label="FloatingWidget">
        <FloatingWidget onToggle={() => setIsOpen((open) => !open)} />
      </ErrorBoundary>
      {showExport && (
        <ErrorBoundary label="ExcelExportModal">
          <ExcelExportModal isOpen={showExport} onClose={() => setShowExport(false)} />
        </ErrorBoundary>
      )}
    </>
  )
}

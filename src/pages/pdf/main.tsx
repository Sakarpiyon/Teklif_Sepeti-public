import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { PdfApp } from './PdfApp'
import './pdf.css'

const container = document.getElementById('root')
if (!container) {
  throw new Error('Root element not found')
}

createRoot(container).render(
  <StrictMode>
    <PdfApp />
  </StrictMode>
)

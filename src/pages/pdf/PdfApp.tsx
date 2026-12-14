import { useEffect, useMemo, useState } from 'react'
import type { PdfPayload } from '../../shared/types/pdf'
import { getPdfPayload, clearPdfPayload } from '../../shared/services/storage/pdfStorage'
import { getLogoPayload } from '../../shared/services/storage/logoStorage'
import defaultLogoUrl from '../../assets/teklif_sepeti_logo.png?url'

function bufferToDataUrl(buffer: ArrayBuffer, mime: string) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach((value) => {
    binary += String.fromCharCode(value)
  })
  return `data:${mime};base64,${btoa(binary)}`
}

function formatDate(value?: string) {
  if (!value) return ''
  const parts = value.split('-')
  if (parts.length !== 3) return value
  const [year, month, day] = parts
  return `${day}.${month}.${year}`
}

function formatNumber(value: number) {
  return value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatMoney(value: number, currency: string) {
  return `${formatNumber(value)} ${currency}`
}

export function PdfApp() {
  const [payload, setPayload] = useState<PdfPayload | null>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const totalItems = useMemo(() => payload?.items ?? [], [payload])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const id = params.get('id')
    if (!id) {
      setError('Teklif verisi bulunamadi.')
      return
    }
    getPdfPayload(id)
      .then((data) => {
        if (!data) {
          setError('Teklif verisi bulunamadi.')
          return
        }
        setPayload(data)
        void clearPdfPayload(id)
      })
      .catch(() => setError('Teklif verisi okunamadi.'))
  }, [])

  useEffect(() => {
    getLogoPayload()
      .then((logo) => {
        if (!logo) return
        setLogoUrl(bufferToDataUrl(logo.buffer, logo.mime))
      })
      .catch(() => null)
  }, [])

  useEffect(() => {
    if (!payload) return
    const timer = window.setTimeout(() => {
      window.print()
    }, 600)
    return () => window.clearTimeout(timer)
  }, [payload, logoUrl])

  useEffect(() => {
    if (!payload) return
    if (payload.header.offerNo) {
      document.title = `${payload.header.offerNo}.pdf`
    }
  }, [payload])

  if (error) {
    return (
      <div className="pdf-error">
        <h1>Teklif PDF</h1>
        <p>{error}</p>
      </div>
    )
  }

  if (!payload) {
    return (
      <div className="pdf-loading">
        <div>Teklif hazirlaniyor...</div>
      </div>
    )
  }

  const { header, items } = payload
  const currency = header.currency || ''
  const baseVatRate = header.vatRate ?? 0
  const baseDiscountRate = header.discountRate ?? 0
  const lineItems = items.map((item) => {
    const lineSubtotal = item.quantity * item.unitPrice
    const lineDiscountRate = item.discountRate ?? baseDiscountRate
    const lineVatRate = item.vatRate ?? baseVatRate
    const lineDiscount = lineSubtotal * (lineDiscountRate / 100)
    const lineTaxable = lineSubtotal - lineDiscount
    const lineVat = lineTaxable * (lineVatRate / 100)
    const lineTotal = lineTaxable + lineVat
    return {
      ...item,
      lineSubtotal,
      lineDiscountRate,
      lineVatRate,
      lineDiscount,
      lineVat,
      lineTotal,
    }
  })
  const subtotal = lineItems.reduce((sum, item) => sum + item.lineSubtotal, 0)
  const discountTotal = lineItems.reduce((sum, item) => sum + item.lineDiscount, 0)
  const vatTotal = lineItems.reduce((sum, item) => sum + item.lineVat, 0)
  const grandTotal = subtotal - discountTotal + vatTotal

  return (
    <div className="pdf-page">
      <div className="pdf-toolbar no-print">
        <button type="button" onClick={() => window.print()}>
          Yazdir
        </button>
        <button type="button" onClick={() => window.close()}>
          Kapat
        </button>
      </div>

      <header className="pdf-header">
        <div className="pdf-header__left">
          <div className="pdf-title">TEKLIF FORMU</div>
          <div className="pdf-meta">
            <div><strong>Teklif No:</strong> {header.offerNo}</div>
            <div><strong>Tarih:</strong> {formatDate(header.offerDate)}</div>
          </div>
        </div>
        <div className="pdf-header__right">
          {logoUrl ? <img src={logoUrl} alt="Logo" /> : <img src={defaultLogoUrl} alt="Logo" />}
          {header.companyInfo && <div className="pdf-company">{header.companyInfo}</div>}
        </div>
      </header>

      <section className="pdf-info">
        <div className="pdf-block">
          <div className="pdf-block__title">Musteri Bilgileri</div>
          <div className="pdf-block__content">{header.customerInfo}</div>
        </div>
        <div className="pdf-block">
          <div className="pdf-block__title">Teklif Bilgileri</div>
          <div className="pdf-block__content">
            <div><strong>Hazirlayan:</strong> {header.preparedBy}</div>
            <div><strong>Teslimat:</strong> {formatDate(header.deliveryDate)}</div>
            <div><strong>Gecerlilik:</strong> {header.validity}</div>
            <div><strong>Odeme:</strong> {header.payment}</div>
            <div><strong>Nakliye:</strong> {header.shipping}</div>
          </div>
        </div>
      </section>

      <section className="pdf-table">
        <table>
          <colgroup>
            <col style={{ width: '46%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '6%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '6%' }} />
            <col style={{ width: '15%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Urun / Malzeme Aciklama</th>
              <th className="align-right">Miktar</th>
              <th>Birim</th>
              <th className="align-right">Birim Fiyat</th>
              <th className="align-right">Indirim %</th>
              <th className="align-right">KDV %</th>
              <th className="align-right">Tutar</th>
            </tr>
          </thead>
          <tbody>
            {lineItems.map((item, index) => {
              return (
                <tr key={`${item.name}-${index}`}>
                  <td>{item.name}</td>
                  <td className="align-right">{formatNumber(item.quantity)}</td>
                  <td>{item.unit}</td>
                  <td className="align-right">{formatMoney(item.unitPrice, currency)}</td>
                  <td className="align-right">{item.lineDiscountRate ? item.lineDiscountRate : ""}</td>
                  <td className="align-right">{item.lineVatRate}</td>
                  <td className="align-right">{formatMoney(item.lineTotal, currency)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {totalItems.length === 0 && <div className="pdf-empty">Urun bulunamadi.</div>}
      </section>

      <section className="pdf-footer">
        <div className="pdf-terms">
          <div className="pdf-terms__header">
            <div className="pdf-block__title">Teklif Sartlari</div>
          </div>
          <div className="pdf-block__content pre-line">{header.offerTerms}</div>
        </div>
        <div className="pdf-summary">
          <div className="pdf-summary__row">
            <span>Ara Toplam</span>
            <strong>{formatMoney(subtotal, currency)}</strong>
          </div>
          <div className="pdf-summary__row">
            <span>Indirim Toplami</span>
            <strong>{formatMoney(discountTotal, currency)}</strong>
          </div>
          <div className="pdf-summary__row">
            <span>KDV Toplami</span>
            <strong>{formatMoney(vatTotal, currency)}</strong>
          </div>
          <div className="pdf-summary__row pdf-summary__row--total">
            <span>Genel Toplam</span>
            <strong>{formatMoney(grandTotal, currency)}</strong>
          </div>
        </div>
      </section>
    </div>
  )
}
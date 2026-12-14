import './excelExportModal.css'
import { useEffect, useMemo, useState } from 'react'
import { getCompanyInfo, getOfferTerms, getPreparedBy, setPreparedBy, getPreparedByOptions, getOfferSeries } from '../../../shared/services/storage/settingsStorage'
import { clearExportDraft, getExportDraft, setExportDraft } from '../../../shared/services/storage/exportDraftStorage'
import { useCartStore } from '../hooks/useCartStore'
import { generateExcel } from '../../../shared/services/excel/excelGenerator'
import { openPdfPreview } from '../../../shared/services/pdf/pdfPreview'
import { preparedByOptions } from '../../../shared/constants/preparedByOptions'
import { defaultOfferTerms } from '../../../shared/constants/offerTerms'

type ExcelExportModalProps = {
  isOpen: boolean
  onClose: () => void
}

const paymentOptions = [
  'Nakit-Banka Havale/EFT',
  'Kredi Karti Tek Cekim',
  'Kredi Karti 2 Taksit',
  'Kredi Karti 3 Taksit',
  'Kredi Karti 4 Taksit',
  'Kredi Karti 5 Taksit',
  'Kredi Karti 6 Taksit',
  'Kredi Karti 9 Taksit',
  'Kredi Karti 12 Taksit',
  '30 Gun Vadeli Cek',
  '45 Gun Vadeli Cek',
  '60 Gun Vadeli Cek',
  '90 Gun Vadeli Cek',
  '120 Gun Vadeli Cek',
]

const shippingOptions = ['Aliciya Aittir', 'Fiyata Dahildir', 'Ayrica Fiyatlandirilir']

const validityOptions = [
  '1 Gun',
  '2 Gun',
  '3 Gun',
  '4 Gun',
  '5 Gun',
  '1 Hafta',
  '2 Hafta',
  '3 Hafta',
  '4 Hafta',
]

const vatOptions = [
  { label: '% 0', value: 0 },
  { label: '% 1', value: 1 },
  { label: '% 10', value: 10 },
  { label: '% 20', value: 20 },
]

function pad(value: number) {
  return value.toString().padStart(2, '0')
}

function formatDateInput(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function addDaysToDate(dateValue: string, days: number) {
  const parts = dateValue.split('-')
  if (parts.length !== 3) return dateValue
  const [year, month, day] = parts
  const base = new Date(Number(year), Number(month) - 1, Number(day))
  if (Number.isNaN(base.getTime())) return dateValue
  base.setDate(base.getDate() + days)
  return formatDateInput(base)
}

function normalizeSeries(value: unknown) {
  const normalized = String(value ?? '').trim().toUpperCase()
  return normalized === '' ? 'TKF' : normalized
}

function normalizePreparedByList(value: unknown) {
  if (!Array.isArray(value)) return preparedByOptions
  const cleaned = value.map((item) => String(item).trim()).filter((item) => item.length > 0)
  return cleaned.length > 0 ? cleaned : preparedByOptions
}

function toStringValue(value: unknown, fallback = '') {
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return fallback
  return String(value)
}

function toNumberValue(value: unknown, fallback: number) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function toBooleanValue(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}


function buildOfferNo(series: string, dateValue: string, timeValue: string) {
  const parts = dateValue.split('-')
  if (parts.length !== 3) return `${series}-${dateValue}-${timeValue}`
  const [year, month, day] = parts
  return `${series}-${year}${month}${day}-${timeValue}`
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach((value) => {
    binary += String.fromCharCode(value)
  })
  return btoa(binary)
}

function withTimeout<T>(promise: Promise<T>, ms: number) {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Islem zaman asimina ugradi.')), ms)
    promise
      .then((result) => {
        window.clearTimeout(timer)
        resolve(result)
      })
      .catch((error) => {
        window.clearTimeout(timer)
        reject(error)
      })
  })
}

function chunkItems<T>(items: T[], size: number) {
  const chunks: T[][] = []
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size))
  }
  return chunks
}

function hasItemOverrides(items: { vatRate?: number | null; discountRate?: number | null }[], vatRate: number, discountRate: number | null) {
  return items.some((item) => {
    const itemVat = item.vatRate ?? vatRate
    const itemDiscount = item.discountRate ?? discountRate
    const vatDiffers = itemVat !== vatRate
    const discountDiffers = itemDiscount !== discountRate
    return vatDiffers || discountDiffers
  })
}

function buildEffectiveItems<T extends { vatRate?: number | null; discountRate?: number | null }>(
  items: T[],
  vatRate: number,
  discountRate: number | null,
  applyAll: boolean
) {
  return items.map((item) => ({
    ...item,
    vatRate: applyAll ? vatRate : (item.vatRate ?? vatRate),
    discountRate: applyAll ? discountRate : (item.discountRate ?? discountRate ?? null),
  }))
}

export function ExcelExportModal({ isOpen, onClose }: ExcelExportModalProps) {
  const itemsRaw = useCartStore((state) => state.items)
  const items = Array.isArray(itemsRaw) ? itemsRaw : []
  const clear = useCartStore((state) => state.clear)
  const [customerInfo, setCustomerInfo] = useState('')
  const [companyInfo, setCompanyInfo] = useState('')
  const [preparedBy, setPreparedByValue] = useState('')
  const [preparedByList, setPreparedByList] = useState<string[]>(preparedByOptions)
  const [offerDate, setOfferDate] = useState('')
  const [offerTime, setOfferTime] = useState('')
  const [offerNo, setOfferNo] = useState('')
  const [offerSeries, setOfferSeries] = useState('TKF')
  const [offerNoTouched, setOfferNoTouched] = useState(false)
  const [currency, setCurrency] = useState('TL')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [deliveryTouched, setDeliveryTouched] = useState(false)
  const [validity, setValidity] = useState('2 Hafta')
  const [payment, setPayment] = useState(paymentOptions[0])
  const [shipping, setShipping] = useState(shippingOptions[0])
  const [vatRate, setVatRate] = useState(20)
  const [discountRate, setDiscountRate] = useState('')
  const [offerTerms, setOfferTerms] = useState(defaultOfferTerms)
  const [includeImages, setIncludeImages] = useState(false)
  const [draftLoaded, setDraftLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmOverride, setConfirmOverride] = useState<null | 'pdf' | 'excel'>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const preparedByChoices = useMemo(() => {
    const baseList = Array.isArray(preparedByList) && preparedByList.length > 0
      ? preparedByList
      : preparedByOptions
    if (preparedBy && !baseList.includes(preparedBy)) {
      return [preparedBy, ...baseList]
    }
    return baseList
  }, [preparedBy, preparedByList])

  const isDisabled = useMemo(
    () => items.length === 0 || customerInfo.trim() === '' || isSubmitting,
    [items.length, customerInfo, isSubmitting]
  )

  useEffect(() => {
    if (!isOpen) return
    const now = new Date()
    const dateValue = formatDateInput(now)
    const timeValue = `${pad(now.getHours())}${pad(now.getMinutes())}`
    setError(null)
    setIsSubmitting(false)
    setOfferNoTouched(false)

    Promise.all([getPreparedBy(), getPreparedByOptions(), getOfferSeries(), getOfferTerms(), getCompanyInfo(), getExportDraft()])
      .then(([prepared, list, series, terms, company, draft]) => {
        const preparedBase = normalizePreparedByList(list)
        setPreparedByList(preparedBase)
        const preparedValue = typeof prepared === 'string' && preparedBase.includes(prepared) ? prepared : preparedBase[0]
        const seriesValue = normalizeSeries(series)
        setOfferSeries(seriesValue)
        if (draft) {
          const draftCustomerInfo = toStringValue(draft.customerInfo)
          const draftOfferDate = toStringValue(draft.offerDate, dateValue)
          const draftOfferTime = toStringValue(draft.offerTime, timeValue)
          const draftSeries = normalizeSeries(draft.offerSeries ?? seriesValue)
          const draftOfferNo = toStringValue(draft.offerNo)
          const draftPreparedBy = toStringValue(draft.preparedBy)
          const draftCurrency = toStringValue(draft.currency, 'TL')
          const draftDeliveryDate = toStringValue(draft.deliveryDate, addDaysToDate(dateValue, 7))
          const draftValidity = toStringValue(draft.validity, '2 Hafta')
          const draftPayment = toStringValue(draft.payment, paymentOptions[0])
          const draftShipping = toStringValue(draft.shipping, shippingOptions[0])
          const draftVatRate = toNumberValue(draft.vatRate, 20)
          const draftDiscountRate = toStringValue(draft.discountRate)
          const draftOfferTerms = toStringValue(draft.offerTerms, terms || defaultOfferTerms)
          const draftIncludeImages = toBooleanValue(draft.includeImages, false)

          setCustomerInfo(draftCustomerInfo)
          setOfferDate(draftOfferDate)
          setOfferTime(draftOfferTime)
          const shouldRebuild = !offerNoTouched && (draftOfferNo === '' || draftOfferNo.startsWith(draftSeries))
          setOfferNo(shouldRebuild ? buildOfferNo(seriesValue, draftOfferDate, draftOfferTime) : draftOfferNo)
          setCurrency(draftCurrency)
          setDeliveryDate(draftDeliveryDate)
          setDeliveryTouched(true)
          setValidity(draftValidity)
          setPayment(draftPayment)
          setShipping(draftShipping)
          setVatRate(draftVatRate)
          setDiscountRate(draftDiscountRate)
          setOfferTerms(draftOfferTerms)
          setIncludeImages(draftIncludeImages)
          setPreparedByValue(draftPreparedBy || preparedValue)
        } else {
          setCustomerInfo('')
          setOfferDate(dateValue)
          setOfferTime(timeValue)
          setOfferNo(buildOfferNo(seriesValue, dateValue, timeValue))
          setCurrency('TL')
          setDeliveryDate(addDaysToDate(dateValue, 7))
          setDeliveryTouched(false)
          setValidity('2 Hafta')
          setPayment(paymentOptions[0])
          setShipping(shippingOptions[0])
          setVatRate(20)
          setDiscountRate('')
          setOfferTerms(terms || defaultOfferTerms)
          setIncludeImages(false)
          setPreparedByValue(preparedValue)
        }
        setCompanyInfo(company)
        setDraftLoaded(true)
      })
      .catch(() => {
        setCustomerInfo('')
        setOfferDate(dateValue)
        setOfferTime(timeValue)
        setOfferNo(buildOfferNo('TKF', dateValue, timeValue))
        setCurrency('TL')
        setDeliveryDate(addDaysToDate(dateValue, 7))
        setDeliveryTouched(false)
        setValidity('2 Hafta')
        setPayment(paymentOptions[0])
        setShipping(shippingOptions[0])
        setVatRate(20)
        setDiscountRate('')
        setOfferTerms(defaultOfferTerms)
        setIncludeImages(false)
        setPreparedByList(preparedByOptions)
        setPreparedByValue(preparedByOptions[0])
        setCompanyInfo('')
        setDraftLoaded(true)
      })
  }, [isOpen])

  useEffect(() => {
    if (!draftLoaded) return
    if (!isOpen) return
    void setExportDraft({
      customerInfo,
      preparedBy,
      offerDate,
      offerTime,
      offerNo,
      offerSeries,
      currency,
      deliveryDate,
      validity,
      payment,
      shipping,
      vatRate,
      discountRate,
      offerTerms,
      includeImages,
    })
  }, [
    draftLoaded,
    isOpen,
    customerInfo,
    preparedBy,
    offerDate,
    offerTime,
    offerNo,
    offerSeries,
    currency,
    deliveryDate,
    validity,
    payment,
    shipping,
    vatRate,
    discountRate,
    offerTerms,
    includeImages,
  ])

  if (!isOpen) return null

  const safeCustomerInfo = toStringValue(customerInfo)
  const safePreparedBy = toStringValue(preparedBy)
  const safeOfferDate = toStringValue(offerDate)
  const safeOfferNo = toStringValue(offerNo)
  const safeCurrency = toStringValue(currency, 'TL')
  const safeDeliveryDate = toStringValue(deliveryDate)
  const safeValidity = toStringValue(validity, '2 Hafta')
  const safePayment = toStringValue(payment, paymentOptions[0])
  const safeShipping = toStringValue(shipping, shippingOptions[0])
  const safeDiscountRate = toStringValue(discountRate)
  const safeOfferTerms = toStringValue(offerTerms, defaultOfferTerms)

  const handlePreparedByChange = (value: string) => {
    setPreparedByValue(value)
    void setPreparedBy(value)
  }

  const getDiscountValue = () => (discountRate === '' ? null : Number(discountRate))
  const hasOverrides = () => hasItemOverrides(items, vatRate, getDiscountValue())

  const runPdf = async (applyAll: boolean) => {
    if (customerInfo.trim() === '') {
      setError('Musteri bilgisi zorunludur.')
      return
    }
    setError(null)
    const discountValue = getDiscountValue()
    const effectiveItems = buildEffectiveItems(items, vatRate, discountValue, applyAll)
    try {
      await openPdfPreview({
        header: {
          customerInfo: customerInfo.trim(),
          companyInfo: companyInfo.trim(),
          preparedBy: preparedBy.trim(),
          offerNo: offerNo.trim() || buildOfferNo(offerSeries, offerDate, offerTime),
          offerDate,
          currency,
          deliveryDate,
          validity,
          payment,
          shipping,
          vatRate,
          discountRate: discountValue,
          offerTerms,
        },
        items: effectiveItems.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          unit: item.unit ?? 'Adet',
          unitPrice: item.unitPrice,
          discountRate: item.discountRate ?? null,
          vatRate: item.vatRate ?? vatRate,
        })),
      })
      setConfirmClear(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'PDF olusturulamadi.'
      setError(message)
    }
  }

  const runExcel = async (applyAll: boolean) => {
    if (customerInfo.trim() === '') {
      setError('Musteri bilgisi zorunludur.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    const baseOfferNo = offerNo.trim() || buildOfferNo(offerSeries, offerDate, offerTime)
    const discountValue = getDiscountValue()
    const effectiveItems = buildEffectiveItems(items, vatRate, discountValue, applyAll)
    const chunks = chunkItems(effectiveItems, 30)

    try {
      if (chunks.length > 1) {
        window.alert(
          `Sepette ${items.length} urun var. Her dosyada en fazla 30 satir olacak sekilde ${chunks.length} teklif olusturulacak.`
        )
      }

      for (let index = 0; index < chunks.length; index += 1) {
        const suffix = chunks.length > 1 ? `-${String.fromCharCode(65 + index)}` : ''
        const offerNoWithSuffix = `${baseOfferNo}${suffix}`
        const buffer = await withTimeout(
          generateExcel(
            {
              customerInfo: customerInfo.trim(),
              preparedBy: preparedBy.trim(),
              offerNo: offerNoWithSuffix,
              offerDate,
              currency,
              deliveryDate,
              payment,
              shipping,
              validity,
              includeImages,
              vatRate,
              discountRate: discountValue,
              offerTerms,
            },
            chunks[index]
          ),
          20000
        )

        const base64 = arrayBufferToBase64(buffer)
        const filename = `${offerNoWithSuffix}.xlsx`

        const response = await withTimeout(
          new Promise<{ ok?: boolean }>((resolve, reject) => {
            chrome.runtime.sendMessage(
              {
                type: 'DOWNLOAD_EXCEL',
                filename,
                base64,
              },
              (result) => {
                if (chrome.runtime.lastError) {
                  reject(new Error('Indirme basarisiz oldu.'))
                  return
                }
                resolve(result ?? {})
              }
            )
          }),
          10000
        )

        if (response.ok === false) {
          throw new Error('Indirme basarisiz oldu.')
        }
      }

      setConfirmClear(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Excel olusturulamadi.'
      setError(message)
    } finally {
      setIsSubmitting(false)
    setOfferNoTouched(false)
    }
  }

  const requestOverrideConfirm = (action: 'pdf' | 'excel') => {
    if (!hasOverrides()) {
      if (action === 'pdf') {
        void runPdf(false)
      } else {
        void runExcel(false)
      }
      return
    }
    setConfirmOverride(action)
  }

  const handleOfferDateChange = (value: string) => {
    setOfferDate(value)
    if (!offerNoTouched) {
      setOfferNo(buildOfferNo(normalizeSeries(offerSeries), value, offerTime))
    }
    if (!deliveryTouched) {
      setDeliveryDate(addDaysToDate(value, 7))
    }
  }

  useEffect(() => {
    if (!offerNoTouched) {
      setOfferNo(buildOfferNo(normalizeSeries(offerSeries), offerDate, offerTime))
    }
  }, [offerSeries])

  const handleDiscountChange = (value: string) => {
    if (value === '') {
      setDiscountRate('')
      return
    }
    if (!/^\d+$/.test(value)) return
    const numeric = Number(value)
    if (numeric < 1 || numeric > 99) return
    setDiscountRate(value)
  }

  const handlePdf = async () => {
    requestOverrideConfirm('pdf')
  }

  const handleExport = async () => {
    requestOverrideConfirm('excel')
  }

  return (
    <div className="excel-modal__overlay" role="dialog" aria-modal="true">
      <div className="excel-modal">
        <div className="excel-modal__header">
          <div>Teklif Olustur</div>
          <button className="excel-modal__close" type="button" onClick={onClose}>
            Kapat
          </button>
        </div>
        <div className="excel-modal__body">
          <label className="excel-modal__field">
            <span>Musteri Bilgileri</span>
            <textarea
              rows={4}
              placeholder="Musteri Adi/Unvani, Adresi, Telefon, Eposta - Yetkili bilgilerini giriniz"
              value={safeCustomerInfo}
              onChange={(event) => {
                setCustomerInfo(event.target.value)
                setError(null)
              }}
            />
          </label>
          <label className="excel-modal__field">
            <span>Teklifi Hazirlayan</span>
            <select value={safePreparedBy} onChange={(event) => handlePreparedByChange(event.target.value)}>
              {preparedByChoices.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div className="excel-modal__row excel-modal__row--two">
            <label className="excel-modal__field">
              <span>Teklif Tarihi</span>
              <input
                type="date"
                value={safeOfferDate}
                onChange={(event) => handleOfferDateChange(event.target.value)}
              />
            </label>
            <label className="excel-modal__field">
              <span>Teklif No</span>
              <input type="text" value={safeOfferNo} onChange={(event) => { setOfferNoTouched(true); setOfferNo(event.target.value) }} />
            </label>
          </div>
          <div className="excel-modal__row excel-modal__row--three">
            <label className="excel-modal__field">
              <span>Para Birimi</span>
              <select value={safeCurrency} onChange={(event) => setCurrency(event.target.value)}>
                <option value="TL">TL</option>
                <option value="USD">USD</option>
                <option value="EURO">EURO</option>
              </select>
            </label>
            <label className="excel-modal__field">
              <span>Genel KDV Orani</span>
              <select value={vatRate} onChange={(event) => setVatRate(Number(event.target.value))}>
                {vatOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="excel-modal__field">
              <span>Genel Indirim Orani</span>
              <input
                type="number"
                min={1}
                max={99}
                placeholder="1-99"
                value={safeDiscountRate}
                onChange={(event) => handleDiscountChange(event.target.value)}
              />
            </label>
          </div>
          <div className="excel-modal__row excel-modal__row--two">
            <label className="excel-modal__field">
              <span>Teslimat Suresi</span>
              <input
                type="date"
                value={safeDeliveryDate}
                onChange={(event) => {
                  setDeliveryTouched(true)
                  setDeliveryDate(event.target.value)
                }}
              />
            </label>
            <label className="excel-modal__field">
              <span>Teklif Gecerlilik Suresi</span>
              <select value={safeValidity} onChange={(event) => setValidity(event.target.value)}>
                {validityOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="excel-modal__row excel-modal__row--two">
            <label className="excel-modal__field">
              <span>Odeme Sekli</span>
              <select value={safePayment} onChange={(event) => setPayment(event.target.value)}>
                {paymentOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="excel-modal__field">
              <span>Nakliye</span>
              <select value={safeShipping} onChange={(event) => setShipping(event.target.value)}>
                {shippingOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="excel-modal__field">
            <span>Teklif Sartlari</span>
            <textarea
              rows={6}
              value={safeOfferTerms}
              onChange={(event) => setOfferTerms(event.target.value)}
            />
          </label>
          <label className="excel-modal__checkbox">
            <input
              type="checkbox"
              checked={includeImages}
              onChange={(event) => setIncludeImages(event.target.checked)}
            />
            <span>Urun gorsellerini teklife ekle (islem suresi ve dosya boyutu artar)</span>
          </label>
          {error && <div className="excel-modal__error">{error}</div>}
        </div>
        {confirmOverride && (
          <div className="excel-modal__confirm" role="dialog" aria-modal="true">
            <div className="excel-modal__confirm-card">
              <div className="excel-modal__confirm-title">Genel Oran Onayi</div>
              <p>Genel KDV ve Iskonto oranlarini tum urunlere uygulamak ister misiniz?</p>
              <div className="excel-modal__confirm-actions">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOverride(null)
                    if (confirmOverride === "pdf") {
                      void runPdf(true)
                    } else {
                      void runExcel(true)
                    }
                  }}
                >
                  Evet (Genel Oranlari Tumune Uygula)
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setConfirmOverride(null)
                    if (confirmOverride === "pdf") {
                      void runPdf(false)
                    } else {
                      void runExcel(false)
                    }
                  }}
                >
                  Hayir (Urunlere Girilmis Oranlar Degistirilmesin)
                </button>
              </div>
            </div>
          </div>
        )}
        {confirmClear && (
          <div className="excel-modal__confirm excel-modal__confirm-clear" role="dialog" aria-modal="true">
            <div className="excel-modal__confirm-card">
              <div className="excel-modal__confirm-title">Sepeti Temizle</div>
              <p>Excel/PDF olusturuldu. Sepeti temizlemek ister misiniz?</p>
              <div className="excel-modal__confirm-actions">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClear(false)
                    clear()
                    void clearExportDraft()
                    onClose()
                  }}
                >
                  Evet, temizle
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setConfirmClear(false)}
                >
                  Hayir, kalsin
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="excel-modal__footer">
          <button className="excel-modal__secondary" type="button" onClick={handlePdf} disabled={isDisabled}>
            PDF/HTML Olustur
          </button>
          <button className="excel-modal__primary" type="button" onClick={handleExport} disabled={isDisabled}>
            {isSubmitting ? 'Olusturuluyor...' : 'Excel Olustur'}
          </button>
        </div>
      </div>
    </div>
  )
}

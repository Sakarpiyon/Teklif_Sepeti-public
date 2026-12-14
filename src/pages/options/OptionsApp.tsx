import { useEffect, useMemo, useState } from 'react'
import { getCompanyInfo, getOfferTerms, getPreparedBy, setCompanyInfo, setOfferTerms, setPreparedBy, getPreparedByOptions, setPreparedByOptions, getOfferSeries, setOfferSeries } from '../../shared/services/storage/settingsStorage'
import { clearTemplate, getTemplateName, getTemplateUpdatedAt, saveTemplate } from '../../shared/services/storage/templateStorage'
import { clearLogo, getLogoName, getLogoUpdatedAt, saveLogo } from '../../shared/services/storage/logoStorage'
import templateUrl from '../../assets/template.xlsx?url'
import { preparedByOptions } from '../../shared/constants/preparedByOptions'
import { defaultOfferTerms } from '../../shared/constants/offerTerms'

const MAX_TEMPLATE_SIZE = 5 * 1024 * 1024
const MAX_LOGO_SIZE = 2 * 1024 * 1024

function normalizeSheetName(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toLowerCase()
}

function hasWorksheet(workbook: { worksheets: { name: string }[] }, name: string) {
  const target = normalizeSheetName(name)
  return workbook.worksheets.some((sheet) => normalizeSheetName(sheet.name) === target)
}

function formatDate(timestamp: number) {
  const date = new Date(timestamp)
  return date.toLocaleString('tr-TR')
}

function isXlsxFile(file: File) {
  return file.name.toLowerCase().endsWith('.xlsx')
}

function isImageFile(file: File) {
  const name = file.name.toLowerCase()
  return name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.jpeg')
}

export function OptionsApp() {
  const [templateStatus, setTemplateStatus] = useState('Yukleniyor...')
  const [hasCustomTemplate, setHasCustomTemplate] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [preparedBy, setPreparedByValue] = useState('')
  const [preparedByList, setPreparedByList] = useState<string[]>([])
  const [newPreparedBy, setNewPreparedBy] = useState('')
  const [templateError, setTemplateError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const [logoStatus, setLogoStatus] = useState('Yukleniyor...')
  const [hasLogo, setHasLogo] = useState(false)
  const [selectedLogo, setSelectedLogo] = useState<File | null>(null)
  const [logoError, setLogoError] = useState<string | null>(null)

  const [companyInfo, setCompanyInfoValue] = useState('')
  const [offerTerms, setOfferTermsValue] = useState(defaultOfferTerms)
  const [offerSeries, setOfferSeriesValue] = useState('')

  useEffect(() => {
    Promise.all([getTemplateUpdatedAt(), getTemplateName()])
      .then(([updatedAt, name]) => {
        if (updatedAt) {
          const label = name ? `${name} - ${formatDate(updatedAt)}` : formatDate(updatedAt)
          setTemplateStatus(`Ozel sablon yuklu - ${label}`)
          setHasCustomTemplate(true)
        } else {
          setTemplateStatus('Varsayilan sablon kullaniliyor')
          setHasCustomTemplate(false)
        }
      })
      .catch(() => setTemplateStatus('Sablon durumu okunamadi'))

    Promise.all([getPreparedBy(), getPreparedByOptions()])
      .then(([value, list]) => {
        const normalized = list && list.length > 0 ? list : preparedByOptions
        setPreparedByList(normalized)
        setPreparedByValue(value && normalized.includes(value) ? value : normalized[0])
      })
      .catch(() => {
        setPreparedByList(preparedByOptions)
        setPreparedByValue(preparedByOptions[0])
      })

    Promise.all([getLogoUpdatedAt(), getLogoName()])
      .then(([updatedAt, name]) => {
        if (updatedAt) {
          const label = name ? `${name} - ${formatDate(updatedAt)}` : formatDate(updatedAt)
          setLogoStatus(`Ozel logo yuklu - ${label}`)
          setHasLogo(true)
        } else {
          setLogoStatus('Varsayilan logo kullaniliyor')
          setHasLogo(false)
        }
      })
      .catch(() => setLogoStatus('Logo durumu okunamadi'))

    getCompanyInfo()
      .then((value) => setCompanyInfoValue(value))
      .catch(() => setCompanyInfoValue(''))

    getOfferSeries()
      .then((value) => setOfferSeriesValue(String(value ?? 'TKF')))
      .catch(() => setOfferSeriesValue('TKF'))

    getOfferTerms()
      .then((value) => setOfferTermsValue(value || defaultOfferTerms))
      .catch(() => setOfferTermsValue(defaultOfferTerms))
  }, [])

  const uploadLabel = useMemo(() => {
    if (selectedFile) return selectedFile.name
    return 'Dosya secilmedi'
  }, [selectedFile])

  const logoLabel = useMemo(() => {
    if (selectedLogo) return selectedLogo.name
    return 'Logo secilmedi'
  }, [selectedLogo])

  const handleFileChange = (file: File | null) => {
    setSelectedFile(file)
    setTemplateError(null)
    if (!file) return
    if (!isXlsxFile(file)) {
      setTemplateError('Sadece .xlsx dosyalari desteklenir.')
      setSelectedFile(null)
      return
    }
    if (file.size > MAX_TEMPLATE_SIZE) {
      setTemplateError('Dosya boyutu 5MB sinirini asiyor.')
      setSelectedFile(null)
    }
  }

  const handleLogoChange = (file: File | null) => {
    setSelectedLogo(file)
    setLogoError(null)
    if (!file) return
    if (!isImageFile(file)) {
      setLogoError('Sadece PNG veya JPG dosyalari desteklenir.')
      setSelectedLogo(null)
      return
    }
    if (file.size > MAX_LOGO_SIZE) {
      setLogoError('Logo boyutu 2MB sinirini asiyor.')
      setSelectedLogo(null)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return
    setIsUploading(true)
    setSaveMessage(null)
    setTemplateError(null)
    try {
      const buffer = await selectedFile.arrayBuffer()
      const ExcelJSImport = await import('exceljs')
      const workbook = new ExcelJSImport.Workbook()
      await workbook.xlsx.load(buffer)
      const hasMainSheet = hasWorksheet(workbook, 'Sayfa1')
      if (!hasMainSheet) {
        setTemplateError('Yuklenen dosyada "Sayfa1" adinda bir sayfa bulunmalidir.')
        return
      }
      await saveTemplate(buffer, selectedFile.name)
      setTemplateStatus(`Ozel sablon yuklu - ${selectedFile.name} - ${formatDate(Date.now())}`)
      setHasCustomTemplate(true)
      setSelectedFile(null)
    } catch {
      setTemplateError('Sablon okunamadi. Lutfen gecerli bir .xlsx dosyasi yukleyin.')
    } finally {
      setIsUploading(false)
    }
  }

  const handleLogoUpload = async () => {
    if (!selectedLogo) return
    setLogoError(null)
    try {
      const buffer = await selectedLogo.arrayBuffer()
      await saveLogo(buffer, selectedLogo.type || 'image/png', selectedLogo.name)
      const [updatedAt, name] = await Promise.all([getLogoUpdatedAt(), getLogoName()])
      if (updatedAt) {
        const label = name ? `${name} - ${formatDate(updatedAt)}` : formatDate(updatedAt)
        setLogoStatus(`Ozel logo yuklu - ${label}`)
        setHasLogo(true)
        setSelectedLogo(null)
        setSaveMessage('Logo kaydedildi')
        setTimeout(() => setSaveMessage(null), 1500)
      } else {
        setLogoError('Logo kaydedilemedi. Lutfen tekrar deneyin.')
      }
    } catch {
      setLogoError('Logo yuklenemedi. Lutfen tekrar deneyin.')
    }
  }

  const handleResetTemplate = async () => {
    await clearTemplate()
    setTemplateStatus('Varsayilan sablon kullaniliyor')
    setHasCustomTemplate(false)
    setTemplateError(null)
  }

  const handleResetLogo = async () => {
    await clearLogo()
    setLogoStatus('Varsayilan logo kullaniliyor')
    setHasLogo(false)
    setLogoError(null)
  }

  const handleSavePreparedByList = async () => {
    const normalized = preparedByList.map((name) => name.trim()).filter((name) => name.length > 0)
    const finalList = normalized.length > 0 ? normalized : preparedByOptions
    setPreparedByList(finalList)
    await setPreparedByOptions(finalList)
    if (!finalList.includes(preparedBy)) {
      const next = finalList[0]
      setPreparedByValue(next)
      await setPreparedBy(next)
    }
    setSaveMessage('Kaydedildi')
    setTimeout(() => setSaveMessage(null), 1500)
  }

  const handleAddPreparedBy = () => {
    const value = newPreparedBy.trim()
    if (!value) return
    if (preparedByList.includes(value)) {
      setNewPreparedBy('')
      return
    }
    setPreparedByList((prev) => [...prev, value])
    setNewPreparedBy('')
  }

  const handleSavePreparedBy = async () => {
    await setPreparedBy(preparedBy.trim())
    setSaveMessage('Kaydedildi')
    setTimeout(() => setSaveMessage(null), 1500)
  }

  const handleSaveCompanyInfo = async () => {
    await setCompanyInfo(companyInfo.trim())
    setSaveMessage('Kaydedildi')
    setTimeout(() => setSaveMessage(null), 1500)
  }

  const handleSaveOfferSeries = async () => {
    const value = String(offerSeries ?? '').trim().toUpperCase()
    await setOfferSeries(value)
    setOfferSeriesValue(value)
    setSaveMessage('Kaydedildi')
    setTimeout(() => setSaveMessage(null), 1500)
  }

  const handleSaveOfferTerms = async () => {
    await setOfferTerms(offerTerms.trim())
    setSaveMessage('Kaydedildi')
    setTimeout(() => setSaveMessage(null), 1500)
  }

  return (
    <div className="options">
      <header className="options__header">
        <div className="options__title">Ayarlar</div>
        <div className="options__subtitle">Sablon yukleme ve temel tercihler</div>
      </header>

      <section className="options__card">
        <div className="options__label">Excel Sablonu Ayarlari</div>
        <div className="options__hint">{templateStatus}</div>
        <a className="options__button options__button--ghost" href={templateUrl} download="Teklif_Sablonu.xlsx">
          Ornek Sablonu Indir (xlsx)
        </a>
        <div className="options__note">
          Kendi sablonunuzu olusturmak icin once yukaridaki ornek dosyayi indirin. "Sayfa1" sekmesindeki
          basliklari koruyun ve hucre yapisini degistirmeyin; eklenti verileri bu sablona basar.
        </div>
        <div className="options__row">
          <label className="options__file">
            <input
              type="file"
              accept=".xlsx"
              onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
            />
            <span>{uploadLabel}</span>
          </label>
          <button
            className="options__button"
            type="button"
            onClick={handleUpload}
            disabled={!selectedFile || isUploading}
          >
            {isUploading ? 'Yukleniyor...' : 'Sablonu Yukle'}
          </button>
          {hasCustomTemplate && (
            <button className="options__button options__button--ghost" type="button" onClick={handleResetTemplate}>
              Varsayilan Sablona Don
            </button>
          )}
        </div>
        {templateError && <div className="options__error">{templateError}</div>}
      </section>

      <section className="options__card">
        <div className="options__label">Logo Ayarlari</div>
        <div className="options__hint">{logoStatus}</div>
        <div className="options__note">Logo, PDF/HTML teklif ciktilarinda kullanilmak uzere saklanir. Logo sectikten sonra Kaydet'e basin.</div>
        <div className="options__row">
          <label className="options__file">
            <input
              type="file"
              accept=".png,.jpg,.jpeg"
              onChange={(event) => handleLogoChange(event.target.files?.[0] ?? null)}
            />
            <span>{logoLabel}</span>
          </label>
          <button className="options__button" type="button" onClick={handleLogoUpload} disabled={!selectedLogo}>
            Logo Kaydet
          </button>
          {hasLogo && (
            <button className="options__button options__button--ghost" type="button" onClick={handleResetLogo}>
              Varsayilan Logoya Don
            </button>
          )}
        </div>
        {logoError && <div className="options__error">{logoError}</div>}
      </section>

      <section className="options__card">
        <div className="options__label">Teklif Veren Firma Bilgileri</div>
        <div className="options__hint">PDF/HTML cikti basliginda kullanilir.</div>
        <textarea
          className="options__textarea"
          rows={4}
          value={companyInfo}
          onChange={(event) => setCompanyInfoValue(event.target.value)}
          placeholder="Firma adi, adres, telefon, e-posta"
        />
        <button className="options__button" type="button" onClick={handleSaveCompanyInfo}>
          Kaydet
        </button>
      </section>

            <section className="options__card">
        <div className="options__label">Teklif Seri</div>
        <div className="options__hint">Teklif numarasi ve dosya adinin baslangici. Bos birakirsa TKF kullanilir.</div>
        <div className="options__row">
          <input
            className="options__input"
            placeholder="TKF"
            value={offerSeries}
            onChange={(event) => setOfferSeriesValue(event.target.value)}
          />
          <button className="options__button" type="button" onClick={handleSaveOfferSeries}>
            Kaydet
          </button>
        </div>
      </section>

<section className="options__card">
        <div className="options__label">Teklif Sartlari Varsayilan Metin</div>
        <div className="options__hint">PDF/HTML ve modalda otomatik gelir. En fazla 6 satir kullanin.</div>
        <textarea
          className="options__textarea"
          rows={6}
          value={offerTerms}
          onChange={(event) => setOfferTermsValue(event.target.value)}
        />
        <button className="options__button" type="button" onClick={handleSaveOfferTerms}>
          Kaydet
        </button>
      </section>

      <section className="options__card">
        <div className="options__label">Teklifi Hazirlayan (Liste)</div>
        <div className="options__hint">Listeyi duzenleyin, sonra kaydedin. Son secilen varsayilan kalir.</div>
        <div className="options__list">
          {preparedByList.map((name, index) => (
            <div key={`${name}-${index}`} className="options__list-row">
              <input
                className="options__input"
                value={name}
                onChange={(event) => {
                  const value = event.target.value
                  setPreparedByList((prev) => prev.map((item, i) => (i === index ? value : item)))
                }}
              />
              <button
                className="options__button options__button--ghost"
                type="button"
                onClick={() => setPreparedByList((prev) => prev.filter((_, i) => i != index))}
              >
                Sil
              </button>
            </div>
          ))}
        </div>
        <div className="options__row">
          <input
            className="options__input"
            placeholder="Yeni isim ekle"
            value={newPreparedBy}
            onChange={(event) => setNewPreparedBy(event.target.value)}
          />
          <button className="options__button options__button--ghost" type="button" onClick={handleAddPreparedBy}>
            Ekle
          </button>
          <button className="options__button" type="button" onClick={handleSavePreparedByList}>
            Listeyi Kaydet
          </button>
        </div>
        <div className="options__row">
          <select
            className="options__input"
            value={preparedBy}
            onChange={(event) => setPreparedByValue(event.target.value)}
          >
            {preparedByList.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <button className="options__button" type="button" onClick={handleSavePreparedBy}>
            Varsayilani Kaydet
          </button>
        </div>
      </section>

      {saveMessage && <div className="options__success">{saveMessage}</div>}
    </div>
  )
}

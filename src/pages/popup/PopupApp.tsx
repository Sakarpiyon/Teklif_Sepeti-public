import { useEffect, useState } from 'react'
import { CartWidget } from '../../features/cartWidget/components/CartWidget'
import logoUrl from '../../assets/teklif_sepeti_logo.png?url'
import { getExtensionMode, setExtensionMode, type ExtensionMode } from '../../shared/services/storage/settingsStorage'
import type { TrainingContext } from '../../shared/types/training'

type OfferStatus =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'no_training' }
  | { state: 'no_context' }
  | { state: 'ok'; context: TrainingContext }
  | { state: 'error'; message: string }

type ActiveTab = {
  id: number
  url?: string
}

function getActiveTab(): Promise<ActiveTab | null> {
  return chrome.tabs
    .query({ active: true, currentWindow: true })
    .then((tabs) => (tabs?.[0]?.id ? { id: tabs[0].id, url: tabs[0].url } : null))
}

function isSupportedUrl(url?: string) {
  if (!url) return false
  return url.startsWith('http://') || url.startsWith('https://')
}

async function sendToActiveTab<T>(message: object): Promise<T> {
  const tab = await getActiveTab()
  if (!tab) {
    throw new Error('Aktif sekme bulunamadi.')
  }
  if (!isSupportedUrl(tab.url)) {
    throw new Error('Bu sayfada uzanti calismaz. HTTP/HTTPS sayfasinda deneyin.')
  }
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tab.id, message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error('Sayfada uzanti calismiyor. Site erisim iznini kontrol edin.'))
        return
      }
      resolve(response as T)
    })
  })
}

async function startTraining(context: TrainingContext, setStatus: (status: OfferStatus) => void) {
  try {
    await sendToActiveTab({
      type: 'TRAINING_START',
      context,
    })
    window.close()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Egitim baslatilamadi.'
    setStatus({ state: 'error', message })
  }
}

async function checkOfferStatus(setStatus: (status: OfferStatus) => void) {
  setStatus({ state: 'checking' })
  try {
    const response = await sendToActiveTab<{ status: string; context?: TrainingContext }>({
      type: 'OFFER_MODE_CHECK',
    })
    if (!response || response.status === 'error') {
      setStatus({ state: 'error', message: 'Durum okunamadi.' })
      return
    }
    if (response.status === 'no_training') {
      setStatus({ state: 'no_training' })
      return
    }
    if (response.status === 'no_context') {
      setStatus({ state: 'no_context' })
      return
    }
    if (response.status === 'ok') {
      setStatus({ state: 'ok', context: response.context as TrainingContext })
      return
    }
    setStatus({ state: 'error', message: 'Durum okunamadi.' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Durum okunamadi.'
    setStatus({ state: 'error', message })
  }
}

async function refreshOfferMode(setStatus: (status: OfferStatus) => void) {
  try {
    await sendToActiveTab({ type: 'OFFER_MODE_REFRESH' })
    await checkOfferStatus(setStatus)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Teklif modu tetiklenemedi.'
    setStatus({ state: 'error', message })
  }
}

function renderStatus(status: OfferStatus) {
  if (status.state === 'checking') return 'Kontrol ediliyor...'
  if (status.state === 'no_training') return 'Egitim kaydi bulunamadi.'
  if (status.state === 'no_context') return 'Egitim var ama sayfa tipi eslesmedi.'
  if (status.state === 'ok') {
    return status.context === 'productDetail' ? 'Detay sayfasi eslesti.' : 'Liste sayfasi eslesti.'
  }
  if (status.state === 'error') return status.message
  return 'Teklif modu durumu bilinmiyor.'
}

export function PopupApp() {
  const [status, setStatus] = useState<OfferStatus>({ state: 'idle' })
  const [mode, setMode] = useState<ExtensionMode>('offer')
  const [showAbout, setShowAbout] = useState(false)


  const openOptions = () => {
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage()
    } else {
      window.open(chrome.runtime.getURL('src/pages/options/index.html'))
    }
  }

  const modeLabel = mode === 'offer' ? 'Teklif Modu' : mode === 'training' ? 'Egitim Modu' : 'Bekleme'

  const updateMode = async (next: ExtensionMode) => {
    setMode(next)
    await setExtensionMode(next)
    try {
      await sendToActiveTab({ type: 'MODE_UPDATE', mode: next })
    } catch {
      if (next !== 'offer') {
        setStatus({ state: 'idle' })
      }
    }
  }


  useEffect(() => {
    checkOfferStatus(setStatus)
    getExtensionMode().then(setMode).catch(() => setMode('offer'))
  }, [])

  return (
    <div className="popup">
      <header className="popup__header">
        <div className="popup__header-row">
          <div>
            <div className="popup__title">Teklif Sepeti</div>
            <div className="popup__subtitle">Teklif sepeti modu ve egitim</div>
          </div>
          <button className="popup__settings" type="button" onClick={openOptions}>
            Ayarlar
          </button>
        </div>
      </header>

      <section className="popup__card">
        <div className="popup__label">Calisma Modu</div>
        <div className="popup__row">
          <button
            className={`popup__button ${mode === 'offer' ? 'popup__button--active' : ''}`.trim()}
            type="button"
            onClick={() => updateMode('offer')}
          >
            Teklif Modu
          </button>
          <button
            className={`popup__button popup__button--ghost ${mode === 'training' ? 'popup__button--active' : ''}`.trim()}
            type="button"
            onClick={() => updateMode('training')}
          >
            Egitim Modu
          </button>
          <button
            className={`popup__button popup__button--ghost ${mode === 'idle' ? 'popup__button--active' : ''}`.trim()}
            type="button"
            onClick={() => updateMode('idle')}
          >
            Bekleme
          </button>
        </div>
        <div className="popup__hint">Secili mod: {modeLabel}. Bekleme modunda sayfaya buton eklenmez.</div>
      </section>

      <section className="popup__card">
        <div className="popup__label">Teklif Modu</div>
        <div className="popup__hint">{renderStatus(status)}</div>
        <div className="popup__row">
          <button className="popup__button" type="button" onClick={() => checkOfferStatus(setStatus)}
            disabled={mode !== 'offer'}>
            Durumu Kontrol Et
          </button>
          <button className="popup__button popup__button--ghost" type="button" onClick={() => refreshOfferMode(setStatus)}
            disabled={mode !== 'offer'}>
            Teklif Modunu Tetikle
          </button>
        </div>
      </section>

      <section className="popup__card">
        <div className="popup__label">Egitim Modu</div>
        <button
          className="popup__button"
          type="button"
          onClick={() => startTraining('productDetail', setStatus)}
          disabled={mode !== 'training'}
        >
          Urun Detay Sayfasini Egit
        </button>
        <button
          className="popup__button popup__button--ghost"
          type="button"
          onClick={() => startTraining('productList', setStatus)}
          disabled={mode !== 'training'}
        >
          Urun Liste Sayfasini Egit
        </button>
        <div className="popup__hint">
          Egitim tamamlandiktan sonra sayfayi yenileyin ve calisma modunu Teklif moduna alin.
        </div>
      </section>

      <CartWidget />

      <section className="popup__card">
        <button className="popup__button popup__button--ghost" type="button" onClick={() => setShowAbout(true)}>
          Eklenti Hakkinda
        </button>
      </section>

      {showAbout && (
        <div className="popup__modal" role="dialog" aria-modal="true">
          <div className="popup__modal-card">
            <div className="popup__modal-header">
              <span>Eklenti Hakkinda</span>
              <button className="popup__modal-close" type="button" onClick={() => setShowAbout(false)}>
                Kapat
              </button>
            </div>
            <div className="popup__modal-body">
              <img className="popup__modal-logo" src={logoUrl} alt="Teklif Sepeti" />
              <p>
                Sectiginiz e-ticaret sitelerindeki urun sayfalari ve urun listeleri uzerinden egiterek kendi Teklif Sepetinizi olusturabilir, sepetinizi ekranda duzenleyip Excel ya da PDF ciktilari haline donusturebilirsiniz.
              </p>
              <button
                className="popup__link"
                type="button"
                onClick={() => chrome.tabs.create({ url: 'https://www.linkedin.com/in/sakarpiyon/' })}
              >
                Oguz GULAY
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

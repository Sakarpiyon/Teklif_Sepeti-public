import './trainingBar.css'
import type { SelectorType, TrainingContext } from '../../../shared/types/training'

type TrainingBarProps = {
  context: TrainingContext | null
  step: string
  selectors: Partial<Record<SelectorType, string>>
  onConfirm: () => void
  onCancel: () => void
  onFinish: () => void
  showToast: boolean
}

const stepCopy: Record<string, string> = {
  selectName: 'Lutfen urun adina tiklayin.',
  selectPrice: 'Lutfen birim fiyat alanina tiklayin.',
  selectImage: 'Lutfen ana urun gorseline tiklayin.',
  selectInjection: 'Teklife Ekle butonu icin referans ogeyi tiklayin.',
  confirmInjection: 'Konum uygun mu? Kaydetmek icin onaylayin.',
  completed: 'Egitim kaydedildi. Sayfa yenileniyor...',
}

const stepTitles: Record<string, { label: string; index: number; total: number }> = {
  selectName: { label: 'Urun Adi', index: 1, total: 4 },
  selectPrice: { label: 'Birim Fiyat', index: 2, total: 4 },
  selectImage: { label: 'Urun Gorseli', index: 3, total: 4 },
  selectInjection: { label: 'Buton Konumu', index: 4, total: 4 },
  confirmInjection: { label: 'Buton Konumu', index: 4, total: 4 },
  completed: { label: 'Tamamlandi', index: 4, total: 4 },
}

const selectorLabels: Record<SelectorType, string> = {
  productName: 'Urun Adi',
  price: 'Birim Fiyat',
  productImage: 'Urun Gorseli',
}

export function TrainingBar({
  context,
  step,
  selectors,
  onConfirm,
  onCancel,
  onFinish,
  showToast,
}: TrainingBarProps) {
  const contextLabel = context === 'productDetail' ? 'Urun Detay' : 'Urun Liste'
  const message = stepCopy[step] ?? 'Egitim modu aktif.'
  const stepInfo = stepTitles[step]

  return (
    <div className="training-bar" data-training-ui="true">
      <div className="training-bar__title">Egitim Modu - {contextLabel}</div>
      {stepInfo && (
        <div className="training-bar__step">
          Adim {stepInfo.index}/{stepInfo.total}: {stepInfo.label}
        </div>
      )}
      <div className="training-bar__message">{message}</div>
      <div className="training-bar__summary">
        {Object.entries(selectorLabels).map(([key, label]) => {
          const value = selectors[key as SelectorType]
          return (
            <div key={key} className="training-bar__summary-item">
              <span className="training-bar__summary-label">{label}:</span>
              <span className="training-bar__summary-value">
                {value ? `OK ${value}` : 'Secilmedi'}
              </span>
            </div>
          )
        })}
      </div>
      <div className="training-bar__actions">
        {step === 'confirmInjection' && (
          <button className="training-bar__button" type="button" onClick={onConfirm}>
            Kaydet
          </button>
        )}
        {step === 'completed' ? (
          <button className="training-bar__button" type="button" onClick={onFinish}>
            Kapat
          </button>
        ) : (
          <button className="training-bar__button training-bar__button--ghost" type="button" onClick={onCancel}>
            Iptal
          </button>
        )}
      </div>
      {showToast && (
        <div className="training-bar__toast" role="status">
          Egitim kaydi basariyla tamamlandi.
        </div>
      )}
    </div>
  )
}

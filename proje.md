# Proje Ozeti: B2B Teklif Hazirlama Eklentisi

Bu dokuman, mevcut kod tabaninin durumunu ve gelistirme planini ozetler.

## Amac
B2B sitelerinden urun verisi toplayan, sanal teklif sepeti olusturan ve Excel/PDF teklif ciktilari ureten tarayici eklentisi.

## Kapsam Disi
- Sunucu tarafi gelistirme
- Platforma ozel (Ticimax vb.) dogrudan API entegrasyonu

## Teknoloji Yigini
- Manifest V3
- React + TypeScript
- Vite + @crxjs/vite-plugin
- Zustand (state)
- ExcelJS (xlsx)
- chrome.storage.local (ayarlar + sepet)

## Mevcut Durum (Ozet)
- MV3 iskelet ve sayfa girisleri (popup, options, content) aktif
- Egitim modu (selector ogretimi) altyapisi var
- Teklif modu: sayfa tespiti + veri kazima akisi var
- Sepet widgeti ve sepet paneli calisiyor
- Excel/PDF teklif modal formu ve indirme akisi mevcut
- Ayarlar sayfasi: sablon, logo, firma bilgileri, teklif seri, teklif sartlari, hazirlayan listesi

## Uygulama Akisi
1) Kullanici egitim modunda sayfa baglamini ve selectorleri kaydeder
2) Teklif modunda urunler sepete eklenir
3) Sepet panelinden "Teklif Olustur" ile modal acilir
4) Modalda teklif bilgileri doldurulur
5) Excel/PDF ciktilari uretilir ve indirilir

## Komutlar
- `npm install`
- `npm run dev` (gelistirme)
- `npm run build` (dist)

## Klasor Yapisi (Ozet)
src/
  features/
    training/
    offerMode/
    cartWidget/
    settings/
    logging/
  shared/
    services/
    components/
    constants/
    types/
  pages/
    popup/
    options/
    pdf/

## Onemli Dosyalar
- `src/features/cartWidget/components/ExcelExportModal.tsx`
- `src/features/cartWidget/components/CartPanel.tsx`
- `src/pages/options/OptionsApp.tsx`
- `src/shared/services/storage/settingsStorage.ts`
- `src/shared/services/storage/exportDraftStorage.ts`
- `src/shared/services/excel/excelGenerator.ts`

## Depolama Anahtarlari (chrome.storage.local)
- `offer_series`: Teklif seri baslangici
- `offer_terms`: Varsayilan teklif sartlari
- `company_info`: Firma bilgileri
- `prepared_by`: Varsayilan hazirlayan
- `prepared_by_options`: Hazirlayan listesi
- `export_draft`: Modal taslagi
- `cart_items`: Sepet urunleri
- `data_start_cell`: Excel veri baslangic hucre adresi

## Teklif Numarasi Kurali
- Format: `{SERIES}-{YYYY}{MM}{DD}-{HH}{mm}`
- SERIES bos ise varsayilan `TKF`

## Bilinen Sorunlar / Izleme
- React #310 hatasi: cozuldu (detaylar asagida).

## Cozum Notu: Teklif Modal Acilmiyordu (React #310)
Semptom: "Teklif Olustur" tiklandiginda modal acilmiyor, UI ErrorBoundary "Minified React error #310" veriyordu.

Kok Neden (muhtemel):
- ExcelExportModal icindeki kontrollu alanlara (input/select/textarea) string olmayan degerlerin gelmesi
  veya modal acik/kapali durumunda hook sirasinin bozulmasi.

Uygulanan Duzeltmeler:
- ExcelExportModal yalnizca acikken mount ediliyor (showExport true iken render).
- Tum kontrollu alanlarda value degerleri stringe normalize ediliyor (safe* alanlari).
- Offer series / prepared by / export draft okumalari normalize edildi (empty/bozuk tipte fallback).
- ErrorBoundary etiketleriyle sorunlu bilesen (ExcelExportModal) izole edildi.

Tekrarlarsa Kontrol Listesi:
1) `chrome.storage.local` degerlerini kontrol et
   - `offer_series`, `prepared_by_options`, `export_draft`, `cart_items`
2) Storage dump (service worker console):
   - `chrome.storage.local.get(null, console.log)`
3) Modal sadece acikken mount oldugunu dogrula
4) ExcelExportModal icindeki safe* value normalize bloklarini geri alma

## Surec Gozlemleri
- ErrorBoundary etiketleme ile hata kaynagi ExcelExportModal olarak bulundu.
- Minified React #310 hook sayisi tutarsizligina isaret ediyor.
- Storage dump'ta `cart_items` JSON string olarak geliyor (zustand persist).
- Service worker console'da `chrome.storage.local.get(...)` ciktisi tekrarli olabiliyor; bu normal.

## TODO
- Excel/PDF akisi icin ek hata raporlama
- Loglama ve gecmis arayuzu
- Egitim modu UX iyilestirme

## Hata Ayiklama Rehberi (Hizli)
1) Eklentiyi yeniden yukle
   - `chrome://extensions` > "Gelistirici modu" acik > "Yeniden yukle"
2) Console hatalarini incele
   - Sayfa console + extension console
3) Storage temizligi (bozuk tip ihtimali)
   - `chrome.storage.local` icindeki `prepared_by_options`, `export_draft`, `offer_series` degerlerini temizle
4) Modal acilmiyorsa
   - `ExcelExportModal` render akisini kontrol et
   - `prepared_by_options` tipinin dizi oldugundan emin ol
5) Build tekrar calistir
   - `npm run build`

## Release Checklist
- [ ] `npm run build` basarili
- [ ] `dist/manifest.json` kontrol edildi
- [ ] Eklenti yuklendi ve popup/options/panel aciliyor
- [ ] Sepet ve Teklif Olustur modal akisi test edildi
- [ ] Excel/PDF ciktilari indiriliyor
- [ ] Ayarlar ekraninda sablon/logo kayitlari calisiyor
- [ ] Versiyon numarasi guncellendi (gerekirse)

## Kullanici Akis Diyagrami (Metin)
Kullanici
  -> Egitim Modu (selectorleri kaydet)
  -> Teklif Modu (urunleri sepete ekle)
  -> Sepet Paneli (urunleri gor)
  -> Teklif Olustur (modal)
  -> Excel/PDF indir

## Notlar
- Modal acilmama problemi genelde storage tip uyumsuzlugundan kaynaklanabilir.
- Bozuk storage durumunda `prepared_by_options` ve `export_draft` temizlenmelidir.

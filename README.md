# B2B Teklif Olusturucu (Browser Extension)

Tarayici tabanli B2B teklif hazirlama araci. B2B urun sayfalarindan verileri kazir, sanal sepete ekler ve Excel formatinda teklif dosyasi uretir.

## Gereksinimler
- Node.js 18+ (veya 20+)
- npm

## Kurulum
```bash
npm install
```

## Gelistirme
```bash
npm run dev
```
Ardindan tarayicida uzantiyi gelistirme modunda yukleyin.

## Build (Production)
```bash
npm run build
```
Cikti `dist/` klasorune olusur.

## Uzanti Yukleme (Chrome/Edge)
1. `chrome://extensions` veya `edge://extensions`
2. Developer Mode ac
3. "Load unpacked" -> `dist/`

## Kullanici Akisi
1. Egitim modu: Popup -> "Urun Detay" veya "Urun Liste" egitimi baslat
2. Alanlari sec (urun adi, fiyat, gorsel, buton konumu)
3. Teklif modu: sayfada "Teklife Ekle (+)" gorunur
4. Sepete urun ekle, panelden kontrol et
5. Excel Olustur -> modalda ust bilgileri gir -> indir

## Sablon Kullanimi
- Varsayilan makrosuz teklif sablonu: `src/assets/template.xlsx`
- Ozel sablon yuklemek icin Options sayfasini kullanin.
- Zorunlu sekmeler:
  - `TEKLIF SUNUMU`
  - `TEKLIF VERISI`
- Eklenti verileri `TEKLIF VERISI` sekmesine yazar.

## Ayarlar (Options)
- Ozel sablon yukleme (IndexedDB)
- Varsayilan sablona don
- Veri baslangic hucre ayari (varsayilan A2)

## Notlar
- Excel uretimi `exceljs` ile yapilir.
- Gorsel gommede WebP -> PNG donusumu uygulanir.

## Test
Bu projede otomatize test yoktur. Temel regression testleri icin:
- Egitim modu (detay/liste)
- Sepet ekleme/silme/miktar
- Ozel sablon yukleme + baslangic hucre ayari
- Excel indirme (gorselli/gorselsiz)

# Dürümcü

Tek parmakla oynanan hızlı servis oyunu (çalışma adı). Gece tezgâhında sıra uzuyor: **malzemelere dokun → "Sar ve ver"**, müşteriler küsmeden yetiştir, jetonla dükkânı geliştir.

## Çalıştırma

Node 24+ gerekir.

```bash
npm ci
npm run dev        # tarayıcıda; telefonun aynı ağdaysa verilen adresle açılır
npm test
```

`npm run build:playtest` yandaki TEST paneliyle (hız/zorluk ayarı, gün atlama, bot) bir test sayfası üretir (`dist-playtest/`).

Geliştirme sunucusunda reklam ve satın almalar **sahtedir**. `?autoplay` eklersen bot oynar (tanıtım videosu kaydı için).

## Android

```bash
npm run android:sync
cd android && ./gradlew assembleDebug   # JDK 21 ve Android SDK gerekir
```

Kurulum yapmadan denemek için: GitHub **Actions** sekmesi → son başarılı *CI* çalışması → `durumcu-debug-apk`. Bu APK yalnızca Google **test reklamları** gösterir; satın alma düğmeleri yalnızca Play ürünleri tanımlıysa görünür.

## Yapı

| Klasör | İçerik |
|---|---|
| `src/core` | Oyun mantığı: deterministik, DOM'suz, testli |
| `src/meta` | Kayıt, görevler, hediye, yükseltmeler, dil (TR/EN) |
| `src/services` | Reklam, satın alma, ses ve titreşim |
| `src/render`, `src/app.ts` | Kodla üretilen çizimler ve ekranlar |
| `android` | Capacitor Android projesi |

## Belgeler

- [Oyun tasarımı](docs/OYUN_TASARIMI.md)
- [Gelir planı](docs/GELIR.md)
- [Yayınlama rehberi](docs/YAYINLAMA.md)
- [Yol haritası](docs/YOL_HARITASI.md)
- [Gizlilik politikası taslağı](docs/GIZLILIK_POLITIKASI.md)

## Bu depo herkese açık

Commit etmeden önce: imza anahtarı (`*.jks`, `*.keystore`), `.env*`, `google-services.json`, servis hesabı dosyaları ve kişisel bilgiler depoya **girmez** (`.gitignore` bunları dışarıda tutar; yine de kontrol et).

Yazı tipi: Fredoka (SIL Open Font License). Ayrıntılı haklar için [LICENSE](LICENSE).

# Voltik

Tek parmakla oynanan, hızlı, neon temalı bir yörünge atlama oyunu (çalışma adı).

**Dokun → kıvılcım yörüngeden fırlar → bir sonraki çekirdeği yakala.** Yavaş kalırsan alttan yükselen boşluk yutar. Merkeze yakın geçersen *tam isabet*; art arda 5 tanesi *fever* başlatır.

## Çalıştırma

Node 24+ gerekir.

```bash
npm ci
npm run dev        # tarayıcıda; telefonun aynı ağdaysa verilen adresle açılır
npm test
```

Geliştirme sunucusunda reklam ve satın almalar **sahtedir**. `?autoplay` eklersen bot oynar (tanıtım videosu kaydı için).

## Android

```bash
npm run android:sync
cd android && ./gradlew assembleDebug   # JDK 21 ve Android SDK gerekir
```

Kurulum yapmadan denemek için: GitHub **Actions** sekmesi → son başarılı *CI* çalışması → `voltik-debug-apk`. Bu APK yalnızca Google **test reklamları** gösterir; satın alma kapalıdır.

## Yapı

| Klasör | İçerik |
|---|---|
| `src/core` | Oyun mantığı: deterministik, DOM'suz, testli |
| `src/meta` | Kayıt, görevler, hediye, kostümler, dil (TR/EN) |
| `src/services` | Reklam, satın alma, ses ve titreşim |
| `src/render`, `src/app.ts` | Canvas çizimi ve ekranlar |
| `android` | Capacitor Android projesi |

## Belgeler

- [Oyun tasarımı](docs/OYUN_TASARIMI.md)
- [Gelir planı](docs/GELIR.md)
- [Yayınlama rehberi](docs/YAYINLAMA.md)
- [Yol haritası](docs/YOL_HARITASI.md)
- [Gizlilik politikası taslağı](docs/GIZLILIK_POLITIKASI.md)

## Bu depo herkese açık

Commit etmeden önce: imza anahtarı (`*.jks`, `*.keystore`), `.env*`, `google-services.json`, servis hesabı dosyaları ve kişisel bilgiler depoya **girmez** (`.gitignore` bunları dışarıda tutar; yine de kontrol et).

Ayrıntılı haklar için [LICENSE](LICENSE).

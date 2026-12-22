# Google Play'e yayınlama

Sırayla git. **[sen]** hesabınla yapılacak işler; gerisi depoda hazır.

## 1. Hesaplar [sen]
- **Play Console** (tek seferlik 25 $, 18 yaş üstü). Kasım 2023 sonrası açılan kişisel hesaplarda üretimden önce **en az 12 test kullanıcısıyla kesintisiz 14 gün** kapalı test zorunlu ([Google](https://support.google.com/googleplay/android-developer/answer/14151465)). 15-20 kişi topla; biri ayrılırsa sayı düşmesin.
- **AdMob**: uygulama ekle, 1 ödüllü ve 1 geçiş reklam birimi aç, "Privacy & messaging" altında GDPR mesajı oluştur.

## 2. Geri dönüşü olmayan kararlar [sen]
- **Uygulama kimliği** `com.xixcc.durumcu`: ilk yüklemeden sonra değişmez.
- **İsim**: kısa bir web aramasında aynı adlı bir oyun çıkmadı; bu marka araması değildir. Play'de ve TÜRKPATENT'te bak.

## 3. İmza anahtarı [sen]
Depoya koyma, yedeğini al:
```bash
keytool -genkeypair -v -keystore durumcu-release.jks -alias durumcu -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 durumcu-release.jks   # macOS: base64 -i durumcu-release.jks
```
GitHub > Settings > Secrets and variables > Actions altına ekle:

| Sır | Değer |
|---|---|
| `KEYSTORE_BASE64` | yukarıdaki çıktı |
| `KEYSTORE_PASSWORD`, `KEY_PASSWORD` | parolalar |
| `KEY_ALIAS` | `durumcu` |
| `ADMOB_APP_ID` | `ca-app-pub-...~...` |
| `VITE_ADMOB_REWARDED_ID`, `VITE_ADMOB_INTERSTITIAL_ID` | `ca-app-pub-.../...` |

## 4. Paketi üret
GitHub > Actions > **Release** > Run workflow. Çıkan `durumcu-release-aab` dosyasını indir. Sürüm kodu kendiliğinden artar. Depo herkese açık olduğu için GitHub'a giriş yapan herkes bu dosyayı 7 gün boyunca indirebilir; anahtar içinde değildir.

Yerelde üretmek istersen: `.env.local` doldur, `ADMOB_APP_ID` ve `DURUMCU_KEYSTORE*` değişkenlerini ver, `npm run build:release && npx cap sync android && cd android && ./gradlew bundleRelease`.

## 5. Gizlilik politikası
1. [sen] `site/privacy.html` içindeki köşeli parantezli üç alanı doldur.
2. [sen] GitHub > Settings > Pages > Source: **GitHub Actions**.
3. Actions > **Pages** > Run workflow. Adres: `https://<kullanıcı>.github.io/<depo>/privacy.html`

## 6. Play Console
1. Uygulama oluştur: Oyun, ücretsiz.
2. Metin ve görseller: [`store/listing.md`](../store/listing.md), `store/graphics/`.
3. AAB'yi önce **Dahili test** kanalına yükle (Play App Signing'i kabul et).
4. **Para kazanma > Ürünler > Tek seferlik ürünler**: kimlikler birebir aynı olmalı. Oyun yalnızca tanımlı ürünlerin düğmesini gösterir.

| Ürün kimliği | İçerik | Öneri |
|---|---|---|
| `remove_ads` | Geçiş reklamlarını kaldırır | 79,99 TL |
| `starter_pack` | 500 jeton + altın tente | 49,99 TL |
| `coins_small` | 500 jeton | 29,99 TL |
| `coins_large` | 3000 jeton | 119,99 TL |

Fiyatlar öneridir. Ödeme almak için satıcı hesabı gerekir; deneme alımları için "Lisans testi"ne e-postanı ekle.

5. **Uygulama içeriği** formları:
   - Gizlilik politikası: 5. adımdaki adres
   - Reklam: **Evet**
   - Hedef kitle: **13 ve üzeri** (çocukları seçersen çok daha sıkı kurallar gelir)
   - İçerik derecelendirme: şiddet, kumar, kullanıcı etkileşimi yok
   - Veri güvenliği (AdMob için; güncel listeyi [Google'ın AdMob rehberinden](https://developers.google.com/admob/android/privacy/play-data-disclosure) doğrula): yaklaşık konum (IP'den), cihaz veya diğer kimlikler, uygulama etkileşimleri, tanılama. Amaç: reklam, analiz, dolandırıcılık önleme. Aktarımda şifreli. Hesap yok.
   - Reklam kimliği beyanı: **Evet**, reklam için
6. AdMob panelindeki `app-ads.txt` satırını geliştirici sitene koy (mağaza kaydındaki web sitesinin kök dizinine).
7. Dahili test → **Kapalı test** (12+ kişi, 14 gün) → üretim erişimi başvurusu → yayın.

## Yayından önce gerçek telefonda dene
- [ ] Ses, müzik, titreşim, geri tuşu, çentikli ekran
- [ ] Ödüllü ve geçiş reklamı (kendi gerçek reklamlarına **tıklama**; hesap kapanır)
- [ ] Lisans testiyle her ürün: satın al, uygulamayı silip kur, "reklam kaldır" geri geliyor mu
- [ ] Bir gün boyunca kendin ve birkaç kişi oynasın: fiyatlar ve zorluk

## iOS
Mac, Xcode ve yıllık 99 $ Apple Developer hesabı gerekir; henüz yapılmadı.

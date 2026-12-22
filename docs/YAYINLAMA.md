# Yayınlama rehberi (Android)

## Hesaplar
1. **Google Play Console** (tek seferlik $25, 18 yaş üstü).
   Yeni kişisel hesaplarda üretime çıkmadan önce en az **12 test kullanıcısı, kesintisiz 14 gün** kapalı test şartı var. Erken başla. [Google yardım sayfası](https://support.google.com/googleplay/android-developer/answer/14151465)
2. **AdMob** hesabı: uygulama, 1 ödüllü ve 1 geçiş reklam birimi.

> Kendi gerçek reklamlarına asla tıklama; hesap kapanır. Geliştirirken test kimliklerini kullan.

## Önce karar ver
- **Uygulama kimliği** `com.xixcc.durumcu`: ilk yüklemeden sonra DEĞİŞTİRİLEMEZ (`capacitor.config.json`, `android/app/build.gradle`).
- **İsim:** "Dürümcü" çalışma adı; mağaza ve marka araması yap.

## İmza anahtarı (depo DIŞINDA tut, yedekle)
```bash
keytool -genkeypair -v -keystore ~/durumcu-release.jks -alias durumcu -keyalg RSA -keysize 2048 -validity 10000
```

## Yayın paketi
```bash
cp .env.example .env.local        # reklam birimi kimliklerini doldur
export ADMOB_APP_ID='ca-app-pub-...~...'
export DURUMCU_KEYSTORE="$HOME/durumcu-release.jks"
export DURUMCU_KEY_ALIAS=durumcu
read -rs DURUMCU_KEYSTORE_PASSWORD && export DURUMCU_KEYSTORE_PASSWORD
export DURUMCU_KEY_PASSWORD="$DURUMCU_KEYSTORE_PASSWORD"
npm run build:release && npx cap sync android
cd android && ./gradlew bundleRelease
```
Çıktı: `android/app/build/outputs/bundle/release/app-release.aab`. Her yüklemede `versionCode` artır.

## Kontrol listesi
- [ ] Gerçek cihazda test (ses, titreşim, geri tuşu, reklamlar, çentikli ekran)
- [ ] Gizlilik politikası yayında (ör. GitHub Pages) ve mağazaya bağlantısı girildi
- [ ] AdMob "Privacy & messaging": GDPR onay mesajı oluşturuldu
- [ ] `app-ads.txt` geliştirici sitesinde
- [ ] Data safety formu (AdMob reklam kimliği toplar)
- [ ] İçerik derecelendirme; hedef kitle 13+ (çocuk hedeflenirse çok daha sıkı kurallar)
- [ ] Release (küçültülmüş) paketi cihazda denendi

## iOS
Mac, Xcode ve yıllık $99 Apple Developer hesabı gerekir. `npm i @capacitor/ios && npx cap add ios`; ayrıca AdMob `Info.plist` kimliği ve izleme izni (ATT) metni eklenmeli. Henüz yapılmadı.

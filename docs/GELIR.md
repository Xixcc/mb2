# Gelir planı

Rakamlar ve kurallar Aralık 2026 itibarıyladır; uygulamadan önce resmi kaynaktan doğrula.

## Kaynaklar (öncelik sırasıyla)

### 1. Ödüllü reklam (ana gelir) — kodda hazır
Oyuncu kendi ister, o yüzden en yüksek kazanç ve en az kayıp.
- Gün kaybedilince "İkinci şans" (mesai başına bir kez)
- Sonuç ekranında "Kazancı 2x yap"
- Dükkânda "+2 ikram" (çay / jet servis)
- Eklenebilir: günlük hediyeyi 2x, mağazada "reklam izle, 50 jeton al" (günde sınırlı)

### 2. Geçiş reklamı — kodda hazır
Kurallar `src/services/adPolicy.ts`: ilk 2 mesaide yok, en fazla 3 mesaide bir, en az 90 sn arayla, 8 sn'den kısa mesaiden sonra yok, ödüllü reklam izlendiyse yok. Oyun sırasında banner koyma: tek dokunuşlu oyunda yanlış tıklama üretir, hesabı riske atar.

### 3. Uygulama içi satın alma — arayüz hazır, mağaza bağlantısı YOK
| Ürün kimliği | İçerik | Başlangıç fiyat fikri |
|---|---|---|
| `remove_ads` | Geçiş reklamı yok (ödüllü reklam isteğe bağlı kalır) | $2.99 |
| `starter_pack` | Altın tente + 500 jeton | $1.99 |
| `coins_small` | 500 jeton | $0.99 |
| `coins_large` | 3000 jeton | $4.99 |

Bağlamak için: Play Console'da ürünleri aç, sonra `src/services/iap.ts` içindeki `Store` arayüzünü RevenueCat (`@revenuecat/purchases-capacitor`) ya da `cordova-plugin-purchase` ile uygula. "Satın almaları geri yükle" düğmesi de eklenmeli (iOS zorunlu tutar).

### 4. Sonrası
Sezonluk pas, temalı tezgâh paketleri, web portalı sürümü (CrazyGames, Poki gibi; kendi SDK ve kuralları var).

## Gerçekçi beklenti
Gelir ≈ günlük aktif oyuncu × oyuncu başına günlük gelir.
Aşağıdaki oran araştırılmış veri değil, **örnek varsayım**: oyuncu başına günde $0,02 ise 100 oyuncu ≈ ayda $60; 10.000 oyuncu ≈ ayda $6.000. Asıl zorluk oyunu yapmak değil, oyuncu bulmaktır.

Bakılacak ölçümler: 1. gün geri dönüş (hedef %35+), 7. gün (%10+), ortalama oturum süresi, oyuncu başına ödüllü reklam. Bunlar için analitik (ör. Firebase) eklenmeli; henüz yok.

## Oyuncu bulma (ücretsiz)
- TikTok / Reels / Shorts: usta modu anlarının 10-15 sn'lik dikey videoları
- Günlük meydan okuma: "gece mesaisinde X jeton yaptım, geçebilir misin?" paylaşımı (paylaş düğmesi yol haritasında)
- Mağaza görselleri ve ikon A/B testi (Play Console'da hazır)

## Kesintiler ve vergi
- **Mağaza payı:** küçük geliştiriciler için yıllık ilk $1M'da genelde %15 (Apple'da Small Business Program'a başvurmak gerekir). Google, ABD/İngiltere/AEA'da 30 Haziran 2026'dan itibaren yapıyı %10 hizmet + %5 Play faturalama ücreti olarak ayırdı. [Google duyurusu](https://android-developers.googleblog.com/2026/06/play-expanded-billing.html)
- **Türkiye:** GVK mükerrer 20/B, mobil uygulama geliştiricilerine istisna tanıyor: istisna belgesi + ayrı banka hesabı, bankada %15 stopaj. 2026 sınırı 5.300.000 TL olarak aktarılıyor; 2027 sınırı yeniden değerlenir. AdMob gelirinin kapsamı konusunda kaynaklar tam uyumlu değil. **Bir mali müşavire danış.** [Rehber](https://musavirlerkulubu.com.tr/makale/2026-gvk-mukerrer-20b-istisnasi-5300000-tl-kazanc-siniri-rehberi)

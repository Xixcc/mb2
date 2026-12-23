# KAAN_DURUM

Oyun: Dürümcü
Hedef platform: Android (iOS belirlenmedi)
Aşama: MVP (yayın hazırlığı dosyaları depoda, mağazaya yüklenmedi)
Çekirdek döngü: Siparişi oku, malzemelere dokun, sabır bitmeden sar ve ver; jetonla dükkânı büyüt.
Son güncelleme: 2026-12-23

## Aktif görevler (en fazla 3)

- [ ] G-002 | Gerçek telefonda 5 kişiyle oynatma (kullanıcı yapacak; kılavuz: docs/OYNATMA_TESTI.md) | Ajan: Emre | Tur: 1/2 | Bitti: 5 kişi 15'er dakika oynadı; nerede takıldıkları ve tekrar açıp açmadıkları yazıldı | Uyum: gerekmiyor

## Bekleyenler (çıkıştan önce)

- İlk açılış kalabalık (5 menü, yıldız, gece modu, hediye); G-002 sonucuna göre ele alınacak | Kaynak: Kaan
- **BLOCKER:** uygulama içi gizlilik bağlantısı yok, privacy.html boşlukları dolu değil | Kaynak: Burak (docs/UYUM.md #1)
- Açık kaynak lisans ekranı; reklam içerik derecesi sınırı | Kaynak: Burak #2, #3
- Veri güvenliği formu, KVKK sorusu (avukat), vergi (mali müşavir), mağazada görünecek adres, isim sorgusu | Kaynak: Burak #4-#8
- Çökme ve elde tutma ölçümü yok; hangi araçla ölçüleceği seçilmeli | Kaynak: Kaan
- Satın alma, gerçek reklam ve Release iş akışı hiç çalıştırılmadı | Kaynak: Kaan
- Gizlilik sayfasındaki boş alanlar, imza anahtarı, AdMob kimlikleri | Kaynak: Kaan

## V1.1 backlog

- Sezon etkinlikleri (yılbaşı, derbi) | Erteleme: önce çekirdek ve içerik temposu
- iOS | Erteleme: Android verisi gelmeden gereksiz

## Kararlar

- 2026-12-22 | Tür: hızlı servis (zıplama oyunu bırakıldı) | kullanıcı seçimi
- 2026-12-23 | Üç görev (G-001..G-003) onaylandı | kullanıcı: "bütün görevleri hallet"
- 2026-12-22 | İlerledikçe oyunu kolaylaştıran ekip ve büyüyen dükkân | kullanıcı isteği

## Tamamlananlar

- 2026-12-23 | G-001 | Jet servis hedefi ve sipariş okunurluğu | Doğrulama: sanal oyuncu testi 1-30. günlerde en az %40; 320x568 ekranda simge en az 28 px (tarayıcıda ölçüldü, gerçek telefonda değil)
- 2026-12-23 | G-003 | Açılım temposu | Doğrulama: testler; açılımlar 33. güne kadar, her şey sanal oyuncuda 44. günde; kazanma oranı değişmedi
- 2026-12-23 | G-004 | Uyum ön değerlendirmesi | Doğrulama: docs/UYUM.md (kod ve paketler incelendi; web kaynakları yalnızca arama özeti)

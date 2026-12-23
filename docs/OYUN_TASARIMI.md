# Oyun tasarımı: Dürümcü

## Tek cümle
Gece tezgâhında sırada bekleyen mahalleliye, sabırları bitmeden doğru dürümü tek parmakla yetiştir.

## Döngüler
| Süre | Döngü | Kancası |
|---|---|---|
| 3 sn | Siparişe bak → malzemeye dokun → sar ve ver | Yükselen nota, jeton, gülen müşteri |
| 30-90 sn | Bir gün: 3 can, seri → usta modu | Yıldız, yeni malzeme |
| Gün / hafta | Gece Mesaisi, görevler, hediye serisi | Geri dönüş sebebi |
| Uzun vade | Yükseltmeler ve tenteler | Jetonun gideceği yer |

## Tek el kuralı
Oyundaki bütün düğmeler ekranın alt yarısında; "Sar ve ver" en altta ve en büyüğü. Dikey ekran.

## Kurallar
- Sipariş **malzeme sayılarıyla birebir** aynı olmalı; sıra önemsiz. Yanlışsa dürüm çöpe gider, seri sıfırlanır.
- Aynı siparişi iki kişi beklerse en sabırsız olana gider.
- Sabrın %55'inden fazlası varken servis "jet servis": kazanç 1,5x.
- Art arda 5 jet servis: **usta modu** (8 sn, kazanç 2x, sabır yavaş azalır).
- Müşteri sabrı biterse bir can gider.

### Izgara (2. günden itibaren)
Ateş işaretli müşteri dürümü kızarmış ister. Ana düğme "Izgaraya at" olur; 2 göz var. 3 sn'de pişer, sonraki 7 sn içinde alınırsa "çıtır" (kazanç 1,4x), geç kalınırsa yanar. Gerilim: pişerken sıradaki siparişi hazırlamak.

### İkramlar
Çay (herkesin sabrı dolar) ve jet servis (en sabırsız siparişi anında verir). Başlangıçta 2 ve 1 tane; jetonla ya da ödüllü reklamla artar.

### Özel günler
| Gün | Olay | Kural |
|---|---|---|
| 5, 10, 15... | Maç Çıkışı | 2 fazla müşteri, daha çok aceleci, kazanç 1,5x |
| 7, 12, 17... | Teftiş | Yanlış sipariş can götürür, kazanç 1,5x |

| Gün | Yenilik |
|---|---|
| 1 | Et, domates, soğan; sıradaki düğme zıplayarak öğretir |
| 2 | Patates, kedi müşteri (çift et), ızgara |
| 3 | Turşu, aceleci müşteri |
| 4 | Acı sos, Gece Mesaisi açılır |
| 5 | VIP müşteri |
| 6 | Ayran |
| 7 | Ekmek arası |
| 8 | Biber |

Sayılar `src/core/config.ts` içindedir.

## Gelişme: ekip ve ekipman
Temel zorluk sabittir; oyuncu ilerledikçe kazandığı jetonla işi kolaylaştırır.

| Gün | Açılan | Etkisi | Fiyat |
|---|---|---|---|
| 3 / 13 / 26 | Çırak 1-3 | Izgaradaki dürümü servis eder, gittikçe hızlanır | 250 / 1500 / 5000 |
| 8 / 22 | Çaycı 1-2 | Bekleyen müşteriye çay verir | 900 / 3500 |
| 17 | Izgaracı | Dürüm yanmaz, tam çıtır kalır | 2500 |
| 6 / 19 | Güçlü ocak 1-2 | Daha hızlı pişirme | 500 / 2500 |
| 28 | Büyük döner | Et hazır gelir | 5000 |
| 1 / 11 / 24 | Rahat tabure 1-3 | Sabır +%10 | 120 / 900 / 3500 |
| 2 / 15 / 33 | Işıklı tabela 1-3 | Bahşiş +%15 | 150 / 1500 / 6000 |
| 10 | Yedek can | +1 can | 1200 |
| 9 / 31 | Keskin bıçak 1-2 | Usta modu daha erken | 800 / 4500 |

Her seviyenin kendi açılma günü vardır; 1. günden 33. güne kadar en fazla 3 günde bir yenilik çıkar. Sanal oyuncu (0,8 sn, her günü bir kez, tekrar ve reklamsız) her şeyi 44. günde alır; tekrar oynayan ya da reklamla kazancı katlayan daha erken alır.

| Mekân | Gün | Fiyat | Kazanç | Sabır |
|---|---|---|---|---|
| Seyyar Araba | 1 | - | - | - |
| Büfe | 5 | 600 | +%20 | +%5 |
| Dükkân | 14 | 4000 | +%45 | +%10 |
| Restoran | 30 | 12000 | +%80 | +%15 |

## Yıldızlar ve harita
Her günün üç hedefi: günü bitir, kimseyi kaçırma ve güne göre değişen bir hedef (4 jet servis, hatasız sipariş ya da 2 çıtır dürüm). Haritadan eski günler tekrar oynanır; gün ilerlemez, yıldız ve jeton kazanılır. Her 9 yıldız bir sandık açar (150, 200, 250... jeton).

## Müdavimler
Yedi yüzün her biri adı olan bir müdavim. 8, 30 ve 80 serviste dostluk artar: jeton (60, 150, 400) ve yeni bir replik.

## Ekmek arası (7. günden itibaren)
Müşterilerin yaklaşık %30'u dürüm yerine ekmek ister; tezgâhtaki ekmek düğmesi aç/kapa çalışır.

## Başarımlar
Görevler ekranında; servis, jet servis, çıtır, usta modu, yıldız, ekip ve mekân basamakları.

## Zorluk eğrisi
Aşağıdaki oranlar ekipsiz oyun içindir.

Sanal oyuncuyla ölçülen kazanma oranı (dokunuşlar arası süreye göre):

| Gün | 0,8 sn | 1,1 sn |
|---|---|---|
| 1-6 | %100 | %100 |
| 8-12 | %100 | %80-95 |
| 15+ | %100 | ~%80 |

Müşteri sayısı 14'te, sipariş boyu 5 malzemede, sabır tabanı 12,5 sn'de sabitlenir. Gece Mesaisi'nde ise her serviste sabır biraz daha kısalır.

## Henüz ölçülmeyenler
Sanal oyuncu siparişi okumak için zaman harcamaz ve yanlış dokunmaz; gerçek insan için oranlar daha düşük çıkar. Oynatarak doğrulanmalı.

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
Çay (herkesin sabrı dolar) ve çırak (en sabırsız siparişi anında verir). Başlangıçta 2 ve 1 tane; jetonla ya da ödüllü reklamla artar.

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
| 8 | Biber |

Sayılar `src/core/config.ts` içindedir.

## Zorluk eğrisi
Sanal oyuncuyla ölçülen kazanma oranı (dokunuşlar arası süreye göre):

| Gün | 0,8 sn | 1,1 sn |
|---|---|---|
| 1-6 | %100 | %100 |
| 8-12 | %100 | %80-95 |
| 15+ | %100 | ~%80 |

Müşteri sayısı 14'te, sipariş boyu 5 malzemede, sabır tabanı 12,5 sn'de sabitlenir. Gece Mesaisi'nde ise her serviste sabır biraz daha kısalır.

## Henüz ölçülmeyenler
Sanal oyuncu siparişi okumak için zaman harcamaz ve yanlış dokunmaz; gerçek insan için oranlar daha düşük çıkar. Oynatarak doğrulanmalı.

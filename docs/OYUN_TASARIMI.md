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

| Gün | Yenilik |
|---|---|
| 1 | Et, domates, soğan; sıradaki düğme zıplayarak öğretir |
| 2 | Patates, kedi müşteri (çift et) |
| 3 | Turşu, aceleci müşteri |
| 4 | Acı sos, Gece Mesaisi açılır |
| 5 | VIP müşteri |
| 6 | Ayran |
| 8 | Biber |

Sayılar `src/core/config.ts` içindedir.

## Henüz ölçülmeyenler
Denge yalnızca botla doğrulandı (yarım saniyede bir dokunuşla 20. güne kadar geçilebiliyor). İnsan için hız ve zorluk doğru mu, oynatarak bakılmalı.

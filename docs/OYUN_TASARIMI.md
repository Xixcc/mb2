# Oyun tasarımı

## Tek cümle
Neon bir boşlukta yörüngeden yörüngeye sıçrayan bir kıvılcımı, tek dokunuşun zamanlamasıyla yukarı taşı.

## Döngüler
| Süre | Döngü | Kancası |
|---|---|---|
| 2 sn | Nişan al → fırlat → yakala | Zamanlama tatmini, yükselen nota |
| 30-90 sn | Koşu: kombo → fever → ölüm → tekrar | "Bir daha": tek düğmeyle anında yeniden başlar |
| Gün | Günlük meydan okuma, hediye serisi | Geri dönüş sebebi |
| Hafta | Görevler, kostüm koleksiyonu | Uzun vadeli hedef |

## Tek el kuralı
- Oynanışta ekranın **her yeri** tek düğme.
- Bütün menü eylemleri alt "baş parmak" bölgesinde.
- Dikey ekran kilitli.

## Zorluk eğrisi
Değerler `src/core/config.ts` içindedir.

| Çekirdek sırası | Yenilik |
|---|---|
| 1+ | Sabit çekirdekler, ilk 4 yakalamada nişan çizgisi; ilk yakalamaya kadar ıskalamak cezasız |
| 10+ | Hareketli (yeşil) çekirdek |
| 18+ | Kırılgan (turuncu, kesik çizgili) çekirdek |
| 26+ | Mayın |

Skor arttıkça: yakalama alanı küçülür, yörünge ve boşluk hızlanır. Her 40 skorda arka plan rengi değişir.

## Puan
- Yakalama 1; atlanan her çekirdek +2; tam isabet +kombo (en çok 4).
- Fever: 6 sn boyunca puan 2x, geniş yakalama alanı, yavaş boşluk, mayın bağışıklığı.

## Henüz ölçülmeyenler
Denge yalnızca botla doğrulandı: bölümler **geçilebilir**, ama insan için zorluk doğru mu bilinmiyor. 5-10 kişiye oynatıp ortalama koşu süresine bak (hedef 30-60 sn). İlk ayarlanacaklar: `orbitSpeedStart`, `captureRadiusStart`, `voidStartSpeed`.

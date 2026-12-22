# Oyun tasarımı

## Tek cümle
Evi su basarken ıslanmaktan nefret eden kediyi, tek dokunuşun zamanlamasıyla yumaktan yumağa yukarı kaçır.

## Kimlik
- **Karakter:** ifadeli, çizgi film kedisi (sevinir, korkar, sersemler). Oyuncu bir noktayı değil kediyi kurtarır.
- **Tehdit:** yükselen su ve üstünde lastik ördek.
- **Dünya:** gündüz renkli ev; her 40 skorda yeni oda (Salon, Mutfak, Çocuk Odası, Banyo, Çatı Katı, Gökyüzü).
- **Koleksiyon:** 8 kedi.
- **Görsel dil:** kalın mor kontur, düz canlı renk, tombul düğmeler. Bütün çizimler kodla (`src/render/art.ts`).

## Döngüler
| Süre | Döngü | Kancası |
|---|---|---|
| 2 sn | Nişan al → fırlat → yakala | Zamanlama tatmini, yükselen nota, miyav |
| 30-90 sn | Koşu: kombo → fever → ölüm → tekrar | "Bir daha": tek düğmeyle anında yeniden başlar |
| Gün | Günlük meydan okuma, hediye serisi | Geri dönüş sebebi |
| Hafta | Görevler, kedi koleksiyonu | Uzun vadeli hedef |

## Tek el kuralı
- Oynanışta ekranın **her yeri** tek düğme.
- Bütün menü eylemleri alt "baş parmak" bölgesinde.
- Dikey ekran kilitli.

## Zorluk eğrisi
Değerler `src/core/config.ts` içindedir.

| Çekirdek sırası | Yenilik |
|---|---|
| 1+ | Sabit yumaklar, ilk 4 yakalamada nişan çizgisi; ilk yakalamaya kadar ıskalamak cezasız |
| 6+ | Hareketli yumak (ray üstünde) |
| 11+ | Balon (süre dolunca patlar) |
| 16+ | Kaktüs |

Skor arttıkça: yakalama alanı küçülür, yörünge ve su hızlanır.

## Puan
- Yakalama 1; atlanan her yumak +2; tam isabet +kombo (en çok 4).
- Çılgın Kedi: 6 sn boyunca puan 2x, geniş yakalama alanı, yavaş su, kaktüs bağışıklığı.

## Henüz ölçülmeyenler
Denge yalnızca botla doğrulandı: bölümler **geçilebilir**, ama insan için zorluk doğru mu bilinmiyor. 5-10 kişiye oynatıp ortalama koşu süresine bak (hedef 30-60 sn). İlk ayarlanacaklar: `orbitSpeedStart`, `captureRadiusStart`, `voidStartSpeed`.

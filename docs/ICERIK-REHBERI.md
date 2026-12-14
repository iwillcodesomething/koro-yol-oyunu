# İçerik rehberi

Oyunun bütün metinleri `content/` altındaki JSON dosyalarındadır. Kod değiştirmeden içerik eklenebilir.
Her değişiklikten sonra `pnpm icerik:dogrula --rapor` çalıştırın: şema, tekrarlar, yer tutucular, uzun tire ve
tekrar ölçümü denetlenir. Şema: `packages/motor/src/icerik.ts`.

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `duraklar.json` | Yolculuğun durakları: `{id, yer, resim, asama, saat, girisler, sorular, hamleler}`. |
| `tanisma.json` | `sorular` (oyun başında herkese sorulan, cevabı bir eşya olan sorular) ve `esyalar` (cevap vermeyen için). |
| `sarki-kelimeleri.json` | Şarkı Savaşı kelimeleri. |
| `sarkilar.json` | Mırıldan şarkıları: `{ad, sanatci}`. |
| `emojiler.json` | Eski sürümden kalan oyuncu emojileri (arayüz baş harf gösterir). |

## Durak

- `resim`: çizim etiketi (otobus, yol, mola, benzinlik, otel, prova, sahne, yemek, sehir, doga, kar, pazar).
- `asama`: kalkis, yol ya da varis. Her oyunda bir kalkış, sonra saat sırasıyla yol durakları, sonda bir ya da iki varış.
- `saat`: 1–9, yolculuktaki sırası.
- `girisler`: durağı açan cümle (en az 1). Serif, kısa, küçük bir ayrıntı.
- `sorular`: her durakta en az 3 `kim`, 1 `sirala`, 1 `herkes` (şu an 6/2/2).
  - `soru` kaptanın sesli okuduğu soru (en çok 64 harf), grubun kendisi hakkında.
  - `satir` cevaptan sonra hikâyeye giren satır (en çok 160 harf).
  - Yer tutucular: kim `{x}` seçilen, `{p}` kaptan, `{e}` seçilenin eşyası; sırala `{x} {y} {z}` ilk üç, `{p}` kaptan;
    herkes `{x}` en çok oy alan, `{n}` oy sayısı, `{e}`.
- `hamleler`: en az 3; yıldıza her durakta ikisi sunulur. `metin` düğme yazısı (en çok 24 harf), `satir` hikâye
  satırı, `{x}` yıldız. `kisi: true` olan hamlede yıldız birini seçer: `{k}`. En az bir hamle `kisi` olmalı.

Ek gerekiyorsa yer tutucuya yazılır: `{x:e}` → "Ayşe'ye", `{k:i}` → "Burak'ı". Ekler: e, i, in, de, den, le.
`{e}` ve `{n}` ek almaz. Kesme işareti elle yazılmaz.

## Yazım kuralları

- **Soru** gerçekten o otobüsteki insanlar hakkında olmalı: alışkanlık, huy, yolculuk anı. Herkes hemen birini düşünsün.
- **Satır** tek nefeste okunur: en çok iki kısa cümle, ad önde, sonda küçük bir ters köşe. Açıklama ve ders yok.
  Kötü: "Bu durum herkesi şaşırttı." İyi: "{x} cebini yokladı ve 'bir şey unuttum' dedi. Ne unuttuğunu hâlâ bilmiyoruz."
- Ton temiz ve sıcak: küfür, cinsellik, romantik içerik, beden, sağlık, para, din, siyaset yok. Uzun tire yok.

## Yeni içerik eklemek

1. İlgili dosyaya ekleyin. Yeni bir yer çizimi için önce `Sahne.tsx`'e çizim, `SAHNE_RESIMLERI`'ne etiket.
2. `pnpm icerik:dogrula --rapor` ve `pnpm test` çalıştırın.

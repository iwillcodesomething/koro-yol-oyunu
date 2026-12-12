# İçerik rehberi

Oyunun bütün metinleri `content/` altındaki JSON dosyalarındadır. Kod değiştirmeden içerik eklenebilir.
Her değişiklikten sonra `pnpm icerik:dogrula --rapor` çalıştırın: şema, tekrarlar, yer tutucular, uzun tire ve
tekrar ölçümü denetlenir. Şema: `packages/motor/src/icerik.ts`.

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `sahneler.json` | Bölüm sahneleri: `{yer, resim, olay, iyilik, kazik, ortak, satirlar}`. `resim` çizim etiketi (otobus, yol, mola, benzinlik, otel, prova, sahne, yemek, sehir, doga, kar, pazar). `iyilik/kazik/ortak` hamle düğmelerinin yazısı. `satirlar` bu sahneye özel açılış satırları: `iyilik`, `kazik`, `ihanet`, `ittifak`; `{a}` yapan, `{b}` yapılan. |
| `roller.json` | Unvanlar: `{ad, huy}`. Saçma, kısa, herkesin güleceği ("Çekirdek Baronu"). |
| `hikaye.json` | `seferler` (oyun başı cümlesi), `genel` (sahnede satır yoksa ya da kullanıldıysa), `kursu` ve `kursuSonuc`, `ozel` (grubun ismi `{o}`), `manset` (`{k}` en kazıkçı, `{m}` en melek, `{v}` en çok kazık yiyen), `hedefler` (gizli görevler, `{x}` hedef kişi), `tersler` (ters köşe başlık ve metinleri). |
| `sarki-kelimeleri.json` | Şarkı Savaşı kelimeleri. |
| `sarkilar.json` | Mırıldan şarkıları: `{ad, sanatci}`. |
| `emojiler.json` | Oyuncu emojileri. |

Ek gerekiyorsa yer tutucuya yazılır: `{a:e}` → "Ayşe'ye", `{b:i}` → "Burak'ı". Ekler: e, i, in, de, den, le.

Grubun kendi isimleri lobide eklenir (kişi başı 5, odada en çok 60); her bölüm yüksek ihtimalle biri bir satır
olarak hikâyeye girer.

## Yazım kuralları

- **Satır** tek nefeste okunur: en çok iki kısa cümle, adlar önde, son kelimede küçük bir ters köşe.
  Açıklama yok, ders yok. Kötü örnek: "Bu durum herkesi şaşırttı." İyi örnek: "Ayşe bardağı Burak'a uzattı. Burak çayı bir dikişte bitirdi."
- **Hamle yazısı** düğmeye sığar (en çok ~40 harf) ve sahneye bağlı olur ("Bardağı paylaş", "Bardağı kap").
- **Unvan** iki üç kelime; huy tek cümle.
- **Şarkı kelimesi** en az 5–6 bilinen şarkıda geçmeli; **şarkı** nakaratı mırıldanınca tanınmalı.
- Ton temiz: küfür, cinsellik, romantik içerik yok. Uzun tire kullanılmaz.

## Yeni içerik eklemek

1. İlgili dosyaya ekleyin. Yeni bir yer için önce `Sahne.tsx`'e çizim, `SAHNE_RESIMLERI`'ne etiket.
2. `pnpm icerik:dogrula --rapor` ve `pnpm test` çalıştırın.

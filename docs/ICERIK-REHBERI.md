# İçerik rehberi

Oyunun bütün metinleri `content/` altındaki JSON dosyalarındadır. Kod değiştirmeden içerik eklenebilir.
Her değişiklikten sonra `pnpm icerik:dogrula --rapor` çalıştırın: şema, tekrarlar, yazım ve 10.000 oyunluk
tekrar ölçümü denetlenir. Şema: `packages/motor/src/icerik.ts`.

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `kelimeler.json` | Hain Kim kelimeleri: `{kategori, kelimeler[]}`. Hain yalnız kategoriyi görür. Kategori başına en az 12 kelime. |
| `sarki-kelimeleri.json` | Şarkı Savaşı kelimeleri: Türkçe şarkılarda bolca geçen sözcükler ("Aşk", "Yol", "Deniz"). |
| `sarkilar.json` | Mırıldan eli şarkıları: `{ad, sanatci}`. Herkesin bildiği, nakaratı tanınan şarkılar. |
| `emojiler.json` | Oyuncu emojileri. |

Grubun kendi kelimeleri lobide eklenir (kişi başı 5, odada en çok 60); 6'yı geçince Hain Kim'de kabaca her üç
masadan birinde çıkar. Kelimeyi ekleyen o masada hain olamaz.

## Yazım kuralları

- **Hain Kim kelimesi** ipucu verilebilir, somut ve herkesin bildiği bir şey olsun. Aynı kategorideki kelimeler
  birbirine yakın olsun ki hain kategoriyle bir şey uydurabilsin, ama karışmasın.
- **Şarkı kelimesi** en az 5–6 bilinen şarkıda geçmeli. Çok nadir kelime turu öldürür.
- **Şarkı** gerçekten bilinen, nakaratı mırıldanınca tanınan şarkı olsun. Ad ve sanatçı doğru yazılsın.
- Kısa: kelime en çok 22 harf. Ton temiz: küfür, cinsellik yok.

## Yeni içerik eklemek

1. İlgili dosyaya ekleyin.
2. `pnpm icerik:dogrula --rapor` ve `pnpm test` çalıştırın.

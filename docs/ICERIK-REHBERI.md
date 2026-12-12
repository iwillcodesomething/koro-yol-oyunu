# İçerik rehberi

Oyunun bütün metinleri `content/` altındaki JSON dosyalarındadır. Kod değiştirmeden içerik eklenebilir.
Her değişiklikten sonra `pnpm icerik:dogrula --rapor` çalıştırın: şema, benzersiz kimlik ve metinler,
ad eki kuralı ve 10.000 oyunluk tekrar ölçümü denetlenir. Şema: `packages/motor/src/icerik.ts`.

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `doldur.json` | `{id, soru}`: soruda tam bir `___` boşluğu (en çok 110 harf) |
| `kim-yapar.json` | `{id, soru, rozet, destan}`: "Kim yapar?" sorusu, kazanana verilen rozet, yol defteri satırı (`{ad}` ile) |
| `kim-yazdi.json` | `{id, soru}`: herkesin cevapladığı soru; bir cevap gösterilip yazanı tahmin edilir |
| `yol.json` | `duraklar` (tabelada yazan durak adı), `acilislar`, `kapanislar`, `itiraflar` (`{ad}` ve `{cevap}` ile) |
| `unvanlar.json` | Kadroda herkese verilen unvanlar (40 kişiye yetecek kadar, benzersiz) |
| `emojiler.json` | Oyuncu emojileri |
| `bot-cevaplari.json` | Botların ve cevap az gelince "muavin"in kullandığı kısa cevaplar |

Kimlikler: `d-001`, `k-001`, `y-001` biçiminde.

## Yazım kuralları

- **Kısa.** Soru tek bakışta okunmalı. Uzun cümle, virgüllü açıklama yok.
- **Elle yazılmış gibi.** "Hayal edin ki", "maceraya atıldı", "kahkahalar yükseldi" gibi kalıp yok.
  Sesli okuyunca bir arkadaşın ağzından çıkmış gibi gelmeli.
- **Oyuncuya alan bırak.** Komediyi soru değil cevap yapar. Boşluk, cevabın komik olabileceği yerde dursun.
- **Yerli ve tanıdık.** Otobüs, mola yeri, koro, prova, şef, muavin, tost, çay. Herkesin bildiği durumlar.
- **Ad ekleri:** `{ad}` her zaman yalın kalır (`{ad}'a` yazmayın; ek uyumu adlarda güvenilmez). Cümleyi
  "{ad} …" diye kurun. Doğrulama bunu reddeder.
- **Ton temiz:** küfür, cinsellik, romantizm yok. Kimse gerçekten aşağılanmasın; "Kim yapar?" soruları
  sevimli suçlamalar olsun ("Kim mola yerinde kaybolur?"), incitici olmasın.

## Yeni soru eklemek

1. İlgili dosyaya yeni kimlikle ekleyin.
2. `pnpm icerik:dogrula --rapor` ve `pnpm test` çalıştırın.

# İçerik rehberi

Oyunun bütün metinleri `content/` altındaki JSON dosyalarındadır. Kod değiştirmeden içerik eklenebilir.
Her değişiklikten sonra `pnpm icerik:dogrula --rapor` çalıştırın: şema, kimlikler, koşullardaki bayraklar,
devam sahneleri ve yer tutucular denetlenir. Şema: `packages/motor/src/icerik.ts`.

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `dizi.json` | Dallanan hikâye: `bayraklar`, `sahneler`, `sonlar`. |
| `kisilik.json` | Kişilik testi: `eksenler`, 18 `sorular` (her seçenek eksenlere `etki`), 12 `tipler` (eksen, dilekler, sahne yerine göre `anlar`, `kapanis`), her bayrak için `dilekler` (`var`/`yok` cümlesi), `dilekSonu`. |
| `koro.json` | Defter kayıtlarını sahneye işleyen kalıplar: `soz` (`{a}` söz sahibi, `{m}` söz), `sozHerkes`, `huy`, `ani` (`{m}` sonda) ve `koroSahnesi` (kim kararı, sonuçta `{x}`). |
| `sarki-kelimeleri.json` | Şarkı Savaşı kelimeleri. |
| `sarkilar.json` | Mırıldan şarkıları: `{ad, sanatci}`. |
| `emojiler.json` | Eski sürümden kalan oyuncu emojileri (arayüz baş harf gösterir). |

## Sahne

`{id, bolum, devam?, yer, resim, kosul?, anlatim, secim}`

- `bolum`: `acilis` (ilk sahne), `yol` (ortadakiler) ya da `doruk` (son sahne). Oyun 5–12 sahne sürer.
- `devam: true`: sahne yalnız bir seçeneğin `sonraki` alanıyla gelir ("Kestirmeden git" → "Kestirmede kayıp").
- `resim`: çizim etiketi (otobus, yol, mola, benzinlik, otel, prova, sahne, yemek, sehir, doga, kar, pazar).
- `kosul`: `{var: [bayrak], yok: [bayrak]}`. Koşulu tutan sahne öne alınır; böylece eski bir karar geri döner.
- `anlatim`: en az 2 açılış (biri kurayla seçilir), iki üç kısa cümle, serif okunur.
- `secim`:
  - `{tur: "grup", soru, secenekler}`: bütün otobüs oy verir, çoğunluk kazanır.
  - `{tur: "kahraman", soru, secenekler}`: kahraman gizlice seçer, herkes tahmin eder.
  - `{tur: "kim", soru, sonuc, bayrak?}`: herkes 6 adaydan birini seçer; kazanan yeni kahraman.
  - Seçenek: `{metin, sonuc, bayrak?, sil?, sonraki?}`. `metin` düğme yazısı (kısa), `sonuc` hikâyeye giren satır,
    `bayrak` açılan, `sil` kapanan bayraklar, `sonraki` doğrudan gelecek devam sahnesinin kimliği.

## Son

`{id, baslik, kosul?, satirlar}`. Oyunun sonunda açık bayraklara en çok uyan son seçilir; koşulsuz sonlar yedektir.

## Yer tutucular

`{k}` kahraman, `{r}` ve `{s}` sahnenin iki yan karakteri (adı en az geçenlerden), `{x}` kim kararını kazanan,
`{y}` başka seçeneğe oy veren biri (herkes aynı oyu verdiyse rastgele biri), `{n}` kazanan oy sayısı.
`{m}` defterdeki kaydın metni, `{a}` söz sahibi (yalnız `koro.json`; ek almaz). Tiplerin `anlar` ve `kapanis`
satırlarında yalnız `{r}` (başka bir oyuncu) kullanılır.
Ek yer tutucuya yazılır: `{r:e}` → "Ayşe'ye", `{k:i}` → "Burak'ı". Ekler: e, i, in, de, den, le. Kesme işareti elle
yazılmaz. Kalabalıkta herkesin adı geçsin diye her anlatım ve her sonuç satırında en az bir ad olsun.

## Yazım kuralları

- Otobüsteki biri anlatıyormuş gibi: kısa, somut, kuru mizah. Açıklama, ders, ünlem yığını yok.
  Kötü: "Bu durum herkesi şaşırttı." İyi: "{r} cebini yokladı ve 'bir şey unuttum' dedi. Ne unuttuğunu hâlâ bilmiyoruz."
- Seçenekler gerçekten farklı yollara gitsin; ikisi de aynı sonuca çıkmasın.
- Ton temiz ve sıcak: küfür, cinsellik, romantik içerik, beden, sağlık, para, din, siyaset yok. Uzun tire yok.

## Yeni içerik eklemek

1. `dizi.json`'a ekleyin. Yeni bir bayrak eklerseniz `kisilik.json` `dilekler`'e de iki cümlesini yazın. Yeni bir yer çizimi için önce `Sahne.tsx`'e çizim, `SAHNE_RESIMLERI`'ne etiket.
2. `pnpm icerik:dogrula --rapor` ve `pnpm test` çalıştırın.

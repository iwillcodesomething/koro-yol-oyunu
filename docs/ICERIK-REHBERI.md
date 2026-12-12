# İçerik rehberi

Oyunun bütün metinleri `content/` altındaki JSON dosyalarındadır. Kod değiştirmeden içerik eklenebilir.
Her değişiklikten sonra `pnpm icerik:dogrula --rapor` çalıştırın: şema, benzersiz kimlikler, şablonlardaki havuz ve
değişken adları ve 200 tam oyun simülasyonu denetlenir.

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `karakterler/arketipler.json` | Karakter tipleri: `id`, `ad`, `emoji`, `aciklama` |
| `karakterler/tuhafliklar.json` | Karaktere eklenen tuhaflık cümleleri |
| `karakterler/gizli-hedefler.json` | Gizli hedefler ve makinenin denetlediği `kosul` |
| `eylemler.json` | Kartlar: puan etkileri ve başarı / ters tepme şablonları |
| `sozluk.json` | Bütün senaryoların ortak kelime havuzları |
| `senaryolar/*.json` | Senaryo: giriş, sahneler, olaylar, finaller ve senaryoya özel sözlük |

Kimlikler küçük harf, rakam ve tire olmalı (`selfie-ustasi`), Türkçe karakter kullanılmaz.

## Şablon söz dizimi

| Yazım | Anlamı |
| --- | --- |
| `#nesne#` | `nesne` havuzundan rastgele bir öğe |
| `{yapan}` | Bağlamdaki değişken (oyuncu adı vb.) |
| `{hedef.e}` | Değişkene ek: `Ayşe'ye`, `Burak'a` |
| `#hayvan.buyuk#` | İlk harfi büyüt |
| `{yapan.in.buyuk}` | Ekler zincirlenebilir |

Kullanılabilen ekler: `e` (-e/-a), `i` (-i/-ı/-u/-ü), `in` (-in/-ın…), `de` (-de/-da/-te/-ta), `den` (-den/-dan/-ten/-tan),
`le` (-le/-la), `buyuk`. Ünlü uyumu, sertleşme ve özel adlardaki kesme işareti otomatiktir.

## Bağlamlar ve değişkenler

| Nerede | Değişkenler |
| --- | --- |
| Eylem şablonları | `{yapan}`, `{hedef}`, `{yapanKim}`, `{hedefKim}` (arketip adıyla: "Hesap Uzmanı Bülent") |
| Giriş, sahne, olay | `{biri}`, `{baskasi}` (rastgele iki farklı oyuncu) |
| Final | `{birinci}`, `{ikinci}`, `{sonuncu}`, `{biri}` |

## Havuz kuralları

- Havuz kelimelerine **ek eklemeyin**. Yumuşama (kitap → kitabı) ve iyelik kuralları güvenilir biçimde
  otomatikleştirilemediği için havuzlar yalın hâlde kullanılır. Hâl eki gerekiyorsa ayrı havuz açın:
  `yerde`, `yere`, `yerden` bunun örneğidir ("otobüsün tavan rafında" / "tavan rafına" / "tavan rafından").
- Bir havuz öğesi başka havuz çağırabilir (`"#sifat# bir #nesne#"`), en fazla 8 kat derinlik.
- Aynı genişletme içinde aynı öğe tekrar seçilmemeye çalışılır.

## Hikâye uzunluğu

Bir tur bölümü 3 yuvadır; olay çıkarsa bir yuvayı o alır. Bu yüzden her şablonu **1–2 cümle** tutun.
Telefonda tek ekranda okunabilmeli.

## Ton

Temiz, herkesin güleceği mizah: küfür, cinsellik ve romantizm yok. Kimse gerçekten aşağılanmasın; şakalar
duruma ve karakterin tuhaflığına dayansın.

## Gizli hedef koşulları

`eylemKullan`, `farkliEylem`, `hedefOl`, `azHedefOl`, `farkliHedef`, `ayniHedef`, `basariliHamle`, `tersHamle`, `puanEsigi`.
Alanları `packages/motor/src/icerik/sema.ts` içindeki `KosulSema` tanımlar; mantığı `packages/motor/src/oyun/hedefler.ts`.

## Yeni senaryo eklemek

1. `content/senaryolar/otobus-arizasi.json` dosyasını kopyalayın, `id` ve `ad` alanlarını değiştirin.
2. Sahnelere `duygu`, `zaman` ve 1–4 `emojiler` verin: yer tutucu görsel bunlardan çizilir.
3. `pnpm icerik:dogrula --rapor` ve `pnpm test` çalıştırın. Motor testlerindeki altın kayıt (snapshot) yalnızca
   senaryo seçimi değişirse güncellenmelidir: `pnpm --filter @yol/motor test -u`.

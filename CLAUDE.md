# CLAUDE.md — Yol Hikâyesi

Telefondan oynanan, çok oyunculu, Türkçe bir parti oyunu. Koro otobüs yolculukları, kamplar ve etkinlikler için.
4–40 kişi kendi telefonundan aynı odaya girer. Komediyi oyuncular yazar: boşluk doldurur, birbirini seçer, blöf yapar, oylar.
Her turun kazananı "yol defteri"ne bir satır yazar; oyun sonunda o defter okunur.

## Her oturumda
1. Başlarken oku: `CLAUDE.md`, `docs/DURUM.md`, `docs/KARARLAR.md`, ilgili `docs/yol-haritasi/Vn.md`.
2. Bitirirken güncelle: `docs/DURUM.md` (ne bitti, ne kaldı), yeni kararlar varsa `docs/KARARLAR.md`.
3. Belirsiz bir yerde makul varsayımı seç, `docs/KARARLAR.md`'ye yaz, devam et.

## Değişmez kurallar
- **Harici API yok.** Oyun çalışırken hiçbir yapay zekâ, metin, görsel, analitik ya da reklam servisi çağrılmaz.
  Sorular ve metinler `content/` içerik bankasından gelir; sesler WebAudio ile telefonda üretilir.
- **Dil Türkçe, ton temiz.** Komik ve sürükleyici; küfür, cinsellik, romantik içerik yok.
- **Sunucu yetkilidir.** İstemci yalnızca cevap ve oy gönderir; puan, sonuç ve yol defteri sunucuda hesaplanır.
- **Belirleyici rastgelelik.** Motordaki tüm rastgelelik tek tohumdan (`Rng`) türetilir. `Math.random` motorda yasak.
- **İçerik kodun dışında.** Tüm metinler `content/` altında JSON. zod şeması + şablon denetimi CI'da çalışır.
- Her aşama ayrı dalda geliştirilir, taslak PR açılır. Testler yeşil olmadan "bitti" denmez.
  **Ekrem onay vermeden `main`'e birleştirme yok.**
- İçerik yazarken hedef miktarın tamamını üret; "birkaç örnek" bırakıp geçme. Kısa, el yazısı gibi, şablon kokmayan Türkçe.

## Skill'ler
`.claude/skills/` altında anthropics/skills deposundan iki skill var (kaynak: `.claude/skills/KAYNAK.txt`):
- `frontend-design`: arayüz işinde önce bunu oku. Tasarım dili "gece otobüsü" (bkz. `docs/KARARLAR.md` 37).
- `webapp-testing`: tarayıcıyla deneme. Bu projede tarayıcı denemesi `pnpm tarayici` ile CI'da çalışır.

## Yapı
```
apps/sunucu      Node + Socket.IO. Odalar, zamanlayıcılar, botlar, oyuncuya özel görünüm. İstemci dosyalarını da sunar.
apps/istemci     React + Vite, mobil öncelikli arayüz.
packages/motor   Saf motor: Rng, Türkçe ekler, içerik şeması, oyun planı (soru seçimi), puanlama, yol defteri. Ağdan bağımsız.
packages/protokol İstemci–sunucu mesaj tipleri ve istemci taşımaları (HafifSoket, BellekTasima).
packages/oda     Taşımadan bağımsız oda çekirdeği (fazlar, süreler, botlar): hem Node sunucusu hem telefondaki sunucu kullanır.
apps/istemci/android  Capacitor projesi; YerelSunucu.java telefonda HTTP + WebSocket sunucusu.
content/         Tüm metinler: sorular (doldur, kim-yapar, kim-yazdi), duraklar, unvanlar, bot cevapları.
scripts/         İçerik doğrulama, bot oyunu, tarayıcı denemesi (ekran görüntüleri), paket boyutu.
docs/            Durum, kararlar, yol haritası, içerik rehberi, kurulum.
```

## Komutlar
```
pnpm install
pnpm dev              # sunucu (3000) + istemci (5173, socket'i 3000'e yönlendirir)
pnpm build && pnpm start   # üretim: tek Node süreci, http://localhost:3000
pnpm test             # motor + sunucu birim testleri (Vitest)
pnpm typecheck
pnpm lint
pnpm icerik:dogrula   # içerik şeması ve şablon denetimi
pnpm bot              # gerçek sunucuda 8 kişilik tam bir oyunu botlarla oynatır
pnpm tarayici         # build sonrası: gerçek Chrome bir oyunu oynar, ekran-goruntuleri/ altına kaydeder
pnpm boyut            # ilk yükleme < 1 MB kontrolü (build sonrası)
```

## Oyun kısaca
- Akış: lobi → kadro (herkese unvan) → durak durak turlar → final (yol defteri, ödüller, sıralama).
- Tur türleri: **Boşluğu doldur** (yaz 35 sn, oyla 15 sn), **Kim yapar?** (doğrudan oy), **Kim yazdı?** (yaz, sonra yazanı bul).
- Son durak her zaman "Boşluğu doldur" ve puanlar iki kat. Herkes bitirince faz erken biter; oda sahibi geçebilir.
- Ayrıntı: `packages/motor/src/parti.ts`, `packages/oda/src/oda.ts`, `docs/ICERIK-REHBERI.md`.

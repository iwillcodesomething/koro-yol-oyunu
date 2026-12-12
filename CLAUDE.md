# CLAUDE.md — Yol Hikâyesi

Telefondan oynanan, çok oyunculu, Türkçe bir parti/hikâye oyunu. Koro otobüs yolculukları, kamplar ve etkinlikler için.
4–40 kişi kendi telefonundan aynı siteye girer; herkes bir karakter olur, hamlelerden komik bir hikâye yazılır.

## Her oturumda
1. Başlarken oku: `CLAUDE.md`, `docs/DURUM.md`, `docs/KARARLAR.md`, ilgili `docs/yol-haritasi/Vn.md`.
2. Bitirirken güncelle: `docs/DURUM.md` (ne bitti, ne kaldı), yeni kararlar varsa `docs/KARARLAR.md`.
3. Belirsiz bir yerde makul varsayımı seç, `docs/KARARLAR.md`'ye yaz, devam et.

## Değişmez kurallar
- **Harici API yok.** Oyun çalışırken hiçbir yapay zekâ, metin, görsel, analitik ya da reklam servisi çağrılmaz.
  Hikâyeler `content/` içerik bankasından, görseller repoya konmuş dosyalardan (yoksa yer tutucu SVG'den) gelir.
- **Dil Türkçe, ton temiz.** Komik ve sürükleyici; küfür, cinsellik, romantik içerik yok.
- **Sunucu yetkilidir.** İstemci yalnızca hamle gönderir; puan, sonuç ve hikâye sunucuda hesaplanır.
- **Belirleyici rastgelelik.** Motordaki tüm rastgelelik tek tohumdan (`Rng`) türetilir. `Math.random` motorda yasak.
- **İçerik kodun dışında.** Tüm metinler `content/` altında JSON. zod şeması + şablon denetimi CI'da çalışır.
- Her aşama ayrı dalda geliştirilir, taslak PR açılır. Testler yeşil olmadan "bitti" denmez.
  **Ekrem onay vermeden `main`'e birleştirme yok.**
- İçerik yazarken hedef miktarın tamamını üret; "birkaç örnek" bırakıp geçme.

## Yapı
```
apps/sunucu      Node + Socket.IO. Odalar, zamanlayıcılar, botlar, oyuncuya özel görünüm. İstemci dosyalarını da sunar.
apps/istemci     React + Vite, mobil öncelikli arayüz.
packages/motor   Saf oyun motoru: Rng, gramer motoru, Türkçe ekler, içerik şeması, oyun akışı, puanlama. Ağdan bağımsız.
packages/protokol İstemci–sunucu mesaj tipleri ve istemci taşımaları (HafifSoket, BellekTasima).
packages/oda     Taşımadan bağımsız oda çekirdeği (OdaYoneticisi): hem Node sunucusu hem telefondaki sunucu kullanır.
apps/istemci/android  Capacitor projesi; YerelSunucu.java telefonda HTTP + WebSocket sunucusu.
content/         Tüm metinler (karakterler, eylemler, sözlük, senaryolar).
scripts/         İçerik doğrulama, bot oyunu, paket boyutu kontrolü.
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
pnpm boyut            # ilk yükleme < 1 MB kontrolü (build sonrası)
```

## Gramer motoru kısaca
- `#havuz#` → sözlükten rastgele kelime (iç içe genişler). `#havuz.e#` → ek uygular.
- `{yapan}`, `{hedef}`, `{biri}` … → bağlama göre değişken (oyuncu adları). `{hedef.e}` → "Ayşe'ye", "Burak'a".
- Ekler: `e` (yönelme), `i` (belirtme), `in` (ilgi), `de` (bulunma), `den` (ayrılma), `le` (vasıta), `buyuk` (ilk harf büyük).
- Ayrıntı: `docs/ICERIK-REHBERI.md`.

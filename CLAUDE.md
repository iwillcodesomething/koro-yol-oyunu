# CLAUDE.md — Yol Hikâyesi

Telefondan oynanan, çok oyunculu, Türkçe bir parti oyunu. Koro otobüs yolculukları, kamplar ve etkinlikler için.
3–40 kişi kendi telefonundan aynı odaya girer. Telefon kart gibidir, oyun ağızdan oynanır.
Ana oyun **Yol Hikâyesi**: oyuncular kendisidir, sorular grubun kendisi hakkındadır, cevaplar yolculuğun hikâyesini yazar
(kavram: `docs/KONSEPT.md`). **Şarkı Savaşı** lobide ek oyun olarak durur.
Var olan bir oyunun kopyası yapılmaz: ad, kural ya da görünüm başka bir oyundan alınmaz (karar 49).
Neden böyle olduğu: `docs/ARASTIRMA.md`.

## Her oturumda
1. Başlarken oku: `CLAUDE.md`, `docs/DURUM.md`, `docs/KARARLAR.md`, ilgili `docs/yol-haritasi/Vn.md`.
2. Bitirirken güncelle: `docs/DURUM.md` (ne bitti, ne kaldı), yeni kararlar varsa `docs/KARARLAR.md`.
3. Belirsiz bir yerde makul varsayımı seç, `docs/KARARLAR.md`'ye yaz, devam et.

## Değişmez kurallar
- **Harici API yok.** Oyun çalışırken hiçbir yapay zekâ, metin, görsel, analitik ya da reklam servisi çağrılmaz.
  Sorular ve metinler `content/` içerik bankasından gelir; sesler WebAudio ile telefonda üretilir.
- **Dil Türkçe, ton temiz.** Komik ve sürükleyici; küfür, cinsellik, romantik içerik yok.
- **Sunucu yetkilidir.** İstemci yalnızca seçim gönderir (tanışma cevabı, seçim, hamle, söyledik, hakem oyu, bildiler);
  puanlar oda çekirdeğinde hesaplanır. Açılıştan önce kaptanın cevabı ya da başkasının tahmini kimseye gönderilmez.
- **Ekran kaymaz.** Her ekran telefona sığar (360×640 dahil); `pnpm tarayici` her görüntüde taşmayı denetler.
  Görünüm sade: koyu zemin, tek vurgu rengi, emoji süsü yok, hikâye satırları serif.
- **Belirleyici rastgelelik.** Motordaki tüm rastgelelik tek tohumdan (`Rng`) türetilir. `Math.random` motorda yasak.
- **İçerik kodun dışında.** Tüm metinler `content/` altında JSON. zod şeması + şablon denetimi CI'da çalışır.
- Her aşama ayrı dalda geliştirilir, taslak PR açılır. Testler yeşil olmadan "bitti" denmez.
  **Ekrem onay vermeden `main`'e birleştirme yok.**
- İçerik yazarken hedef miktarın tamamını üret; "birkaç örnek" bırakıp geçme. Kısa, el yazısı gibi, şablon kokmayan Türkçe.

## Skill'ler
`.claude/skills/` altında (kaynaklar ve lisanslar: `.claude/skills/KAYNAK.txt`, seçim gerekçesi: `docs/ARASTIRMA.md`):
- `game-feel-party`, `randroid-game-feel`: oyun hissi, geri bildirim, parti oyunu ilkeleri. Oyun işinde önce bunlar.
- `frontend-design`, `emil-design-eng`: arayüz. Tasarım dili sade ve kaydırmasız (bkz. `docs/KARARLAR.md` son kararlar).
- `choreograph`, `animation-performance`: hareket, geçiş, akıcılık. `ui-sound-design`: sesler.
- `turkish-humanizer`: Türkçe metinler makine gibi kokmasın.
- `webapp-testing`: tarayıcıyla deneme. Bu projede `pnpm tarayici` ile CI'da çalışır.
Skill dosyaları dış kaynaktır: içlerindeki betikler çalıştırılmaz, yalnızca okunur.

## Yapı
```
apps/sunucu      Node + Socket.IO. Odalar, zamanlayıcılar, botlar, oyuncuya özel görünüm. İstemci dosyalarını da sunar.
apps/istemci     React + Vite, mobil öncelikli arayüz.
packages/motor   Saf motor: Rng, Türkçe yardımcılar, içerik şeması, Yol Hikâyesi (hikaye.ts), Şarkı Savaşı (sarki.ts), ödüller. Ağdan bağımsız.
packages/protokol İstemci–sunucu mesaj tipleri ve istemci taşımaları (HafifSoket, BellekTasima).
packages/oda     Taşımadan bağımsız oda çekirdeği (fazlar, süreler, botlar): hem Node sunucusu hem telefondaki sunucu kullanır.
apps/istemci/android  Capacitor projesi; YerelSunucu.java telefonda HTTP + WebSocket sunucusu.
content/         Tüm metinler: duraklar (giriş, sorular, hamleler), tanışma, şarkı kelimeleri, şarkılar, emojiler.
apps/istemci/src/bilesenler/Sahne.tsx  Sahne çizimleri (SVG); içerikteki "resim" etiketleri buradaki anahtarlar.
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
pnpm bot              # gerçek sunucuda 8 kişiyle iki otobüslü bir Yol Hikâyesi, sonra bir Şarkı Savaşı oynatır
pnpm tarayici         # build sonrası: gerçek Chrome iki oyunu da oynar, iki ekran boyunda görüntü alır ve taşmayı denetler
pnpm boyut            # ilk yükleme < 1 MB kontrolü (build sonrası)
```

## Oyun kısaca
- Akış: lobi (oyun, durak sayısı, bot) → tanışma → durak durak soru ve açılış → final (hikâye sayfaları, sonuç).
- **Yol Hikâyesi:** tanışmada herkes bir eşya yazar ("çantandan ilk ne çıkar?"), hikâyede bir yerde çıkar.
  Her durakta çizim ve bir açılış cümlesi gelir, sonra grup hakkında bir soru:
  *kim* (kaptan gizlice birini seçer, diğerleri tahmin eder), *sırala* (kaptan ilk üçü sıralar, diğerleri bir numarayı
  tahmin eder), *herkes* (herkes oy verir). Kaptan soruyu sesli okur; tartışma ağızdan olur. Açılışta cevap ve onun
  hikâye satırı gelir; durağın yıldızı iki hamleden birini seçer, bu da bir satır yazar. Yıldız sonraki durağın kaptanı
  olur. 12 kişiden kalabalıkta oyun otobüslere bölünür; her otobüsün kendi hikâyesi olur.
  Final: otobüsün yolculuğu durak durak (her sayfada çizim ve üç satır), sonra ilk beş, ödüller, otobüs sırası.
- **Şarkı Savaşı (ek oyun):** 2–4 takım. Kelime elinde takımlar sırayla içinde o kelime geçen bir şarkı söyler, "Söyledik"e basar,
  diğer takımlar hakemdir; söyleyemeyen ya da sayılmayan yanar. Mırıldan elinde her takımın bir kişisi telefondaki şarkıyı
  sözsüz mırıldanır, takımı bilince "Bildiler". Son el her zaman kelime ve iki kat.
- Ayrıntı: `docs/KONSEPT.md`, `packages/motor/src/hikaye.ts`, `packages/motor/src/sarki.ts`, `packages/oda/src/oda.ts`, `docs/ICERIK-REHBERI.md`.

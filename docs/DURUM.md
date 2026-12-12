# Durum

_Son güncelleme: 2026-12-12 — Üçüncü deneme: Hain Kim ve Şarkı Savaşı (dal `claude/v1`, taslak PR #1)_

## Neden yeniden yapıldı

Ekrem apk-2'yi (hikâye oyunu) "aşırı sıkıcı, fazla yapay zekâ" buldu; apk-5'i (yazıp oylanan parti oyunu)
"berbat" buldu. Bu sefer önce araştırma yapıldı (`docs/ARASTIRMA.md`): kalabalık grupta tutan oyunlar gizli
rol ve takım oyunları, ortak ekran insanların sesi, telefon kart. Yazı okutan ve yazdıran oyun bırakıldı.

## Bitenler

- **Hain Kim:** masalara bölme (40 kişiye kadar 4 masa), basılı tutunca açılan gizli kart, sesli ipucu sırası,
  telefondan oy, yakalanan hainin son şans tahmini, davullu açılış, oy dağılımı, el puanı.
- **Şarkı Savaşı:** 2–4 takım, kelime eli (sıra, "Söyledik", hakem oyu, yanma), mırıldan eli (şarkı kartı,
  "Bildiler" / "Pas"), son el iki kat, şampiyon takım.
- Lobi: oyun seçimi, takım/masa seçimi ve karıştırma, el sayısı, bot ekleme, grubun kendi kelimeleri.
- Final: podyum, ödüller (mümkünse farklı kişilere), sıralama, "Bir el daha".
- İçerik: 14 kategoride 345 kelime, 157 şarkı kelimesi, 116 şarkı, 60 emoji. 10.000 oyunda aynı kelime setine
  denk gelme 0.
- Arayüz baştan: "oyun masası" tasarımı, takım renkleri, tam ekran el anonsları, kart çevirme, mühürler,
  sayı animasyonları, WebAudio sesleri, titreşim, oyun sırasında ekran açık kalır.
- Skill'ler: `.claude/skills/` altında 9 skill (bkz. `KAYNAK.txt`).
- Testler: motor 41, oda 13, sunucu 11; `pnpm bot` ve `pnpm bot:yerel` iki oyunu da oynar; `pnpm tarayici`
  gerçek Chrome'da iki oyunu da oynayıp her ekranın görüntüsünü CI'a yükler.
- Telefon sunucu modu ve QR katılım aynen duruyor; APK aynı bağlantıda.

## Kalanlar / bilinen eksikler

- Gerçek telefonlarla (4–8 kişi) deneme yapılmadı. Süreler ve puanlar otobüste denenip ayarlanmalı.
- Telefon modu gerçek telefonlarda denenmedi: hotspot'tan erişim, uygulama arka plana geçince oda kapanabilir (karar 34).
- Uygulama simgesi Capacitor'ın varsayılanı.

## Sıradaki adım

Ekrem'in otobüste denemesi ve geri bildirimi; PR'ın incelenip birleştirilmesi.

# Durum

_Son güncelleme: 2026-12-12 — V1 + APK + telefon sunucu modu (dal `claude/v1`, taslak PR)_

## Bitenler (V1)

- Monorepo: `packages/motor` (saf motor), `packages/protokol` (ortak tipler), `apps/sunucu` (Node + Socket.IO),
  `apps/istemci` (React + Vite, telefon öncelikli), `content/`.
- Motor: tohumlu PRNG, Türkçe ek motoru, Tracery benzeri gramer, zod şeması ve içerik denetimi, oyun akışı
  (karakter dağıtma, kart dağıtma, tur çözme, olaylar, puan, gizli hedefler, final).
- İçerik: 40 arketip, 40 tuhaflık, 24 gizli hedef, 8 eylem (72 şablon), 211 sözlük kelimesi,
  1 senaryo ("Otobüs Arızası": 4 giriş, 12 sahne, 20 olay, 6 final).
- Sunucu: 4 harfli oda kodu, katılma, aynı kimlikle geri dönme, host devri, bot ekleme, süreler, ad filtresi,
  herkese kendi görünümü (gizli hedefler sızmaz).
- Telefon arayüzü: giriş, lobi, tanışma kartı, kart ve hedef seçimi, hikâye bölümü, sonuç ve tam hikâye;
  koyu tema, yazı büyütme, titreşim ayarı; yer tutucu sahne görseli (renk geçişi + emoji + efekt).
- Testler: motor (55 test, altın kayıt dahil), sunucu (8 test, gerçek Socket.IO istemcileriyle tam oyun),
  `pnpm bot` (6 telefon + 2 bot, biri hiç basmıyor).
- CI (GitHub Actions), Dockerfile, `docs/KURULUM.md`, `docs/ICERIK-REHBERI.md`.
- Android APK: Capacitor ile sarma, Actions'ta derleme ve GitHub Release; uygulamada sunucu adresi ayarı.
- Render için `render.yaml` ve telefondan kurulum adımları (`docs/KURULUM.md`); artık isteğe bağlı.
- Telefon sunucu modu: APK'da "Bu telefonda oda aç"; Java'da yerel HTTP + WebSocket sunucusu (4 JUnit testi),
  ortak oda çekirdeği `packages/oda` (6 test), lobide QR kod ve adres, arkadaşlar tarayıcıdan katılır.
  Sunucu testlerine yerel protokolle 3 test, `pnpm bot:yerel`, gerçek Chrome ile `pnpm tarayici` (CI'da) eklendi.

## Kalanlar / bilinen eksikler

- Gerçek telefonlarla (4–8 kişi) deneme yapılmadı; yalnızca otomatik istemcilerle denendi.
- Telefon modu gerçek telefonlarda denenmedi: hotspot'tan erişim, ekranın açık kalması, uygulama arka plana geçince
  ne olduğu, 10'dan fazla bağlantıda pil ve ısınma.
- Uygulama simgesi Capacitor'ın varsayılanı; V5'te değişecek.
- Oda sahibi uygulamadan çıkarsa oda kapanabilir (arka plan servisi yok, karar 34).
- Görseller yer tutucu; gerçek görsel kütüphanesi V4'te.
- Tek senaryo var; tekrar oranı testi (`scripts/tekrar-testi.ts`) V3'te.

## Sıradaki adım

APK ile gerçek telefonlarda deneme ve Ekrem'in PR'ı incelemesi, birleştirmesi; ardından V2 (karşılıklı hamleler, ilişkiler, oylama).

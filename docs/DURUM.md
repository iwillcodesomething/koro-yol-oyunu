# Durum

_Son güncelleme: 2026-12-12 — İkinci deneme: parti oyunu (dal `claude/v1`, taslak PR #1)_

## Neden yeniden yapıldı

Ekrem apk-2'yi denedi: "aşırı sıkıcı, fazla yapay zekâ, arayüz de kötü". Uzun makine paragrafları okutan hikâye
oyunu bırakıldı. Yerine komediyi oyuncuların yazdığı hızlı bir parti oyunu yapıldı (bkz. `KARARLAR.md` 36–40).

## Bitenler

- Oyun: kadro (unvanlar), üç tur türü (Boşluğu doldur, Kim yapar?, Kim yazdı?), son durak iki kat, yol defteri,
  5 ödül, sıralama. Turlar bir dakikanın altında; herkes bitirince erken biter.
- İçerik elle yeniden yazıldı: 117 boşluk doldurma, 84 "kim yapar", 60 "kim yazdı" sorusu, 40 durak, 80 unvan,
  60 emoji, 97 bot cevabı, 10'ar açılış, kapanış ve itiraf satırı. 10.000 oyunda aynı soru setine denk gelme: 0.
- Arayüz baştan: "gece otobüsü" tasarımı (LED hat tabelası, krem bilet kâğıdı, mühür), Bungee + Rubik yazı tipleri,
  WebAudio ile üretilen sesler, titreşim, geri sayım, bekleyenler göstergesi, mühür animasyonu, sahne geçişleri.
- Telefon sunucu modu ve QR katılım aynen duruyor; Android sunucusu yazı tipi dosyalarını da sunuyor.
- Skill'ler: `.claude/skills/frontend-design`, `.claude/skills/webapp-testing` (anthropics/skills).
- Testler: motor 46, oda 10, sunucu 11; `pnpm bot`, `pnpm bot:yerel`; `pnpm tarayici` gerçek Chrome'da bir oyunu
  oynayıp her ekranın görüntüsünü CI'a yükler.

## Kalanlar / bilinen eksikler

- Gerçek telefonlarla (4–8 kişi) deneme yapılmadı.
- Telefon modu gerçek telefonlarda denenmedi: hotspot'tan erişim, uygulama arka plana geçince oda kapanabilir (karar 34).
- Uygulama simgesi Capacitor'ın varsayılanı.

## Sıradaki adım

Ekrem'in otobüste denemesi ve geri bildirimi; PR'ın incelenip birleştirilmesi.

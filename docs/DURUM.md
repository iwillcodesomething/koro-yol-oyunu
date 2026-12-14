# Durum

_Son güncelleme: 2026-12-14 — Beşinci deneme: oyuncuların kendisiyle Yol Hikâyesi (dal `claude/v1`, taslak PR #1)_

## Neden yeniden yapıldı

apk-10'da Ekrem fikrin uygulanışını, akışı, metinleri ve arayüzü beğenmedi: "aşırı yapay zekâ" görünüyor, ekran
aşağı yukarı kayıyordu. İlk fikri duruyor (herkes bir karakter, etkileşimler görselli bir hikâye yazar, oyunlar
tekrar etmez) ve karakterlerin **oyuncuların kendisi** olmasını seçti. Kavram: `docs/KONSEPT.md`.

## Bitenler

- **Akış:** lobi → tanışma (herkes bir eşya yazar) → durak durak soru ve açılış → final.
- **Soru türleri:** kim (kaptan gizlice birini seçer, diğerleri tahmin eder), sırala (kaptan ilk üçü sıralar,
  diğerleri bir numarayı tahmin eder), herkes (herkes oy verir). Kaptan soruyu sesli okur.
- **Açılış:** cevap, onun hikâye satırı, bilenler ve puan; durağın yıldızı iki hamleden birini seçer (bazısı birini
  seçtirir), bu da bir satır yazar. Yıldız sonraki durağın kaptanı olur.
- **Kalabalık:** 12 kişiden fazlası otomatik olarak otobüslere bölünür (en çok 4); her otobüs aynı durağı yaşar,
  kendi sorusunu cevaplar, kendi hikâyesini yazar. Geç gelen en küçük otobüse girer, sonraki duraktan oynar.
- **Final:** otobüsün yolculuğu durak durak sayfalar (çizim ve üç satır), sonra ilk beş, dört ödül, otobüs sırası.
- **İçerik:** 34 durak (kalkış, yol, varış), her durakta 2 giriş, 10 soru, 3 hamle; 6 tanışma sorusu, 18 yedek eşya.
  Rastgele iki oyunda soruların yarıdan fazlasının ortak olma ihtimali ölçümde %0.
- **Arayüz:** her ekran telefona sığar, sayfa kaymaz; koyu zemin, tek vurgu rengi, baş harfli yuvarlaklar,
  hikâye satırları serif, emoji süsü yok. Şarkı Savaşı lobide ek oyun.
- **Denemeler:** motor 43, oda 12, sunucu 11 test; `pnpm bot` ve `pnpm bot:yerel` iki modu da oynar.
  `pnpm tarayici` gerçek Chrome'da tam oyun oynar, her ekranı 390×844 ve 360×640 boyunda çeker ve taşma denetler.

## Kalanlar / bilinen eksikler

- Gerçek telefonlarla deneme yapılmadı. Süreler (soru 60 sn, açılış 40 sn) otobüste ayarlanmalı.
- Telefon modu gerçek telefonlarda denenmedi: hotspot'tan erişim, uygulama arka plana geçince oda kapanabilir (karar 34).
- Sahne çizimleri özgün SVG ama basit.

## Sıradaki adım

Ekrem'in otobüste denemesi ve geri bildirimi; PR'ın incelenip birleştirilmesi.

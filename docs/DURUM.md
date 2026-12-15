# Durum

_Son güncelleme: 2026-12-15 — Altıncı deneme: Netflix tarzı dallanan hikâye, 20–40 kişi (dal `claude/v1`, taslak PR #1)_

## Neden yeniden yapıldı

Ekrem beşinci denemeyi (kaptan soruyu cevaplar, ötekiler tahmin eder) istediği şey bulmadı: Netflix'in interaktif
dizileri gibi dallanan bir hikâye istiyor, ama tek kişi değil, aynı anda 20–40 kişi oynayacak. Karakterler yine
oyuncuların kendisi. Kavram: `docs/KONSEPT.md`.

## Bitenler

- **Akış:** lobi → sahne sahne karar ve sonuç → final. Herkesin ekranında aynı sahne aynı anda.
- **Karar türleri:** grup (bütün otobüs oy verir), kahraman (kahraman gizlice seçer, herkes tahmin eder; bilenlerden
  biri sahneyi devralır), kim (6 aday, kazanan yeni kahraman). Karar sırası tekdüze olmasın diye dönüşümlü.
- **Dallanma:** seçenekler bayrak açar ya da kapatır, bazıları doğrudan devam sahnesine gider; bayraklı sahneler
  öne alınır, böylece eski bir karar birkaç sahne sonra geri döner. Son, açık bayraklara göre 16 sondan seçilir.
- **Çeşitlilik:** 86 sahne (14 devam), 258 anlatım, 208 seçenek, 16 son, 20 bayrak. 20 kişi ve 8 sahnede olası hikâye
  sayısı trilyonlarla ölçülür ve lobide yazar. 1000 oyunluk denemede sahne dizilerinin en az 990'ı farklı.
- **Kalabalık:** tek hikâye, en çok 48 kişi. Yan karakterler ve kim adayları adı en az geçenlerden seçilir.
- **Final:** önce son, sonra sahne sahne yolculuk (çizim, iki satır, verilen karar), sonra ilk beş ve beş ödül.
- **Arayüz:** her ekran telefona sığar, sayfa kaymaz; oy dağılımı çubuklarla. Şarkı Savaşı lobide ek oyun.
- **Denemeler:** motor, oda ve sunucu testleri; `pnpm bot` ve `pnpm bot:yerel` iki modu da oynar.
  `pnpm tarayici` gerçek Chrome'da 20 kişilik tam oyun oynar, her ekranı iki boyda çeker ve taşma denetler.

## Kalanlar / bilinen eksikler

- Gerçek telefonlarla ve kalabalıkla deneme yapılmadı. Süreler (karar 35 sn, sonuç 14 sn) otobüste ayarlanmalı.
- Telefon modu: uygulama arka plana geçince oda kapanabilir (karar 34).
- Sahne çizimleri özgün SVG ama basit; 12 yer çizimi 86 sahneyi paylaşıyor.

## Sıradaki adım

Ekrem'in otobüste denemesi ve geri bildirimi; PR'ın incelenip birleştirilmesi.

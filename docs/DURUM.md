# Durum

_Son güncelleme: 2026-12-12 — Dördüncü deneme: Yol Hikâyesi ve Şarkı Savaşı (dal `claude/v1`, taslak PR #1)_

## Neden yeniden yapıldı

apk-2 (hikâye) "aşırı sıkıcı, fazla yapay zekâ", apk-5 (yazılı parti oyunu) "berbat" bulundu. apk-8'deki Hain Kim
var olan bir oyuna ("Imposter Who") fazla benziyordu; kaldırıldı. Bu sefer Ekrem'in ilk fikrine dönüldü
(herkes bir karakter, etkileşimler hikâyeyi yazar, duruma uygun görsel) ve araştırmadaki dersler eklendi:
sesli anlar, kısa yazı, birbirine yönelik gizli seçimler, gizli görevler, aynı anda açılış, takım rekabeti.

## Bitenler

- **Yol Hikâyesi:** tanışma (unvan + huy + gizli görev), bölüm anonsu (yer, çizim, ters köşe), hamle ekranı
  (kime + iyilik/ortaklık/kazık, süre bitene kadar değişir), aynı anda açılış (flaş, davul, satırlar tek tek, puan
  çipleri, sana olanlar), kürsü (sanık sesli savunur, diğerleri 8 sn sonra oy verir, damgalı karar), final
  (manşet, gizli görevler ✓/✗, yolun hikâyesi, podyum, ödüller, takım sırası).
- 8 ters köşe: Pazarlık (ilk bölüm, +20 sn konuşma), Çifte kazık, Bayram, Herkesin gözü üstünde, Kura, İfşa,
  İntikam saati, Son bölüm (iki kat).
- 9 gizli görev türü (ör. "X sana kazık atsın, kışkırt ama belli etme", "Kürsüye çık ve otobüsü kendine inandır").
- Takımlı oyunda hikâyenin ortasında mırıldan molası; hikâye puanlarını ezmesin diye az puanlı.
- İçerik: 55 sahne (12 yer çizimi), 72 unvan, 20 sefer, 245 hikâye satırı, 10 kürsü sorusu, 10 manşet;
  şarkı tarafı aynı (157 kelime, 116 şarkı). Rastgele iki oyunun dört sahnesi birden aynı olma ihtimali %0,02.
- Grubun kendi isimleri ve şakaları hikâyenin ortasına satır olarak girer.
- Şarkı Savaşı aynen duruyor; mırıldanda "Bildiler"e arka arkaya basıp puan toplanamıyor (2,5 sn ara).
- Testler: motor 42, oda 13, sunucu 11; `pnpm bot` ve `pnpm bot:yerel` iki modu da oynar; `pnpm tarayici`
  gerçek Chrome'da iki modu da oynayıp her ekranın görüntüsünü CI'a yükler.
- Telefon sunucu modu, QR katılım ve APK bağlantısı aynen duruyor.

## Kalanlar / bilinen eksikler

- Gerçek telefonlarla (4–8 kişi) deneme yapılmadı. Süreler ve puanlar otobüste denenip ayarlanmalı.
- Telefon modu gerçek telefonlarda denenmedi: hotspot'tan erişim, uygulama arka plana geçince oda kapanabilir (karar 34).
- Sahne çizimleri özgün ama yer tutucu kalitesinde; ileride elle çizilmiş görsellerle değiştirilebilir.
- Uygulama simgesi Capacitor'ın varsayılanı.

## Sıradaki adım

Ekrem'in otobüste denemesi ve geri bildirimi; PR'ın incelenip birleştirilmesi.

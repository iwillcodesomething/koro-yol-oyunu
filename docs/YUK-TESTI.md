# Yük testi

`pnpm yuk --yaz` bu dosyayı yeniden üretir. CI her seferinde `pnpm yuk --hizli` (40 kişi, kötü hotspot) çalıştırır;
oy kaybı ya da tutarsız durum çıkarsa durur.

## Ne benzetiliyor

- Oyunun asıl yolu: oda sahibinin telefonundaki yerel sunucu. Oda sahibi bellekten bağlanır, öteki telefonlar düz
  WebSocket ile (hotspot + tarayıcı). Oda çekirdeği (`@yol/oda`) telefondakiyle aynı koddur; Node üzerinde çalışır.
- Ağ: her mesaj iki yönde de gecikir, sıra korunur. "İyi hotspot" 10–80 ms ve %1 olasılıkla +400 ms sıçrama;
  "kötü hotspot" 40–300 ms ve %5 olasılıkla +1,5 sn sıçrama.
- Kopma: her sahnenin başında her telefon %2 (iyi) ya da %10 (kötü) olasılıkla bağlantıyı koparır. İstemci
  kendiliğinden yeniden bağlanır, aynı cihaz kimliğiyle odaya döner; kopukken bastığı oy cevapsız kalırsa yeniden gönderir.
- Oy: her 3 sahnede bir herkes aynı anda basar (tek patlama), ötekilerde 0–2,5 sn düşünme süresiyle.
- 8 sahnelik oyun; seçim süresi 8 sn (gerçekte 35 sn), sonuç ekranı kısaltıldı.

## Sonuçlar

Sütunlar: kişi, ağ, oynanan sahne, sunucunun kabul ettiği oy, **oy kaybı** (kabul edilip sayılmayan), **tutarsız durum**
(bir telefonun gördüğü sonuç ya da son, oda sahibininkinden farklı), kopma / kopukken basılıp yeniden gönderilen oy,
süre dolduktan sonra gelen oy, onay gecikmesi (basma → sunucunun "aldım"ı) p50 / p95 / p99 / en çok (ms),
durumun telefonlara yayılması (oda sahibinin gördüğü an → telefonun gördüğü an) p50 / p95 / p99 / en çok (ms),
finali gören telefon, telefon başına alınan veri.

| Kişi | Ağ | Sahne | Oy | Oy kaybı | Tutarsız | Kopma / tekrar | Geç | Onay ms | Yayılma ms | Finali gören | Veri |
|---:|---|---:|---:|---:|---:|---:|---:|---|---|---:|---|
| 20 | iyi hotspot | 8 | 158 | 0 | 0 | 4 / 0 | 0 | 94 / 145 / 293 / 443 | 52 / 80 / 456 / 478 | 20/20 | 456 KB (en büyük mesaj 10.1 KB) |
| 20 | kötü hotspot | 8 | 154 | 0 | 0 | 18 / 3 | 0 | 406 / 1921 / 2114 / 2220 | 233 / 1635 / 1774 / 1794 | 20/20 | 579 KB (en büyük mesaj 10 KB) |
| 40 | iyi hotspot | 8 | 315 | 0 | 0 | 10 / 0 | 0 | 94 / 147 / 523 / 541 | 47 / 79 / 414 / 465 | 40/40 | 933 KB (en büyük mesaj 15.1 KB) |
| 40 | kötü hotspot | 8 | 311 | 0 | 0 | 36 / 6 | 0 | 422 / 1899 / 3085 / 3400 | 206 / 1559 / 1748 / 1796 | 40/40 | 1271 KB (en büyük mesaj 15.6 KB) |
| 48 | iyi hotspot | 8 | 379 | 0 | 0 | 3 / 0 | 0 | 95 / 149 / 517 / 707 | 46 / 79 / 396 / 476 | 48/48 | 1037 KB (en büyük mesaj 17.6 KB) |
| 48 | kötü hotspot | 8 | 371 | 0 | 0 | 41 / 8 | 0 | 434 / 1947 / 3204 / 3431 | 208 / 1609 / 1759 / 1800 | 48/48 | 1690 KB (en büyük mesaj 17.6 KB) |

## Yorum

- Kabul edilen her oy sayıldı ve her telefon aynı sonuç satırlarını ve aynı sonu gördü. Oda tek iş parçacıklı bir
  durum makinesi olduğu için aynı anda gelen oylar sırayla işleniyor; yarış durumu yok.
- Gecikmenin büyük kısmı benzetilen ağdan geliyor: iyi ağda onay p50'si (~95 ms) gidiş-dönüş ağ gecikmesine
  (ortalama ~90 ms) çok yakın, yani 48 kişide bile odanın işlem süresi birkaç milisaniye.
- Telefon başına veri, 8 sahnelik bir oyunda 0,5–1,7 MB; hotspot için küçük. Her durum değişikliğinde oyuncuya
  kendi görünümü baştan gönderiliyor. Oda yayınları en sık 120 ms'de bir toplu gönderiyor (faz değişiklikleri hemen);
  bu toplama olmadan 40 kişilik kötü ağda telefon başına veri 2,7 MB ve onay p50'si 1 sn'ydi.
- Kopan telefon birkaç saniye içinde geri dönüyor. Kopukken basılan oy, süre dolmadan geri dönülürse yeniden
  gönderiliyor; süre dolduysa o sahne o kişi için oysuz geçiyor (oyun beklemiyor). "Geç" sütunu bunu sayar.

## Sınırlar

- Bu bir benzetim: gerçek telefonların Wi-Fi yongası, Android'in arka plan kısıtları ve hotspot'un kaç cihaz
  kabul ettiği burada yok. Çoğu Android hotspot'u 10 ile 32 arası cihaza izin verir; daha kalabalık gruplar için
  otobüsün Wi-Fi'ı ya da cep tipi bir router gerekir (README'de anlatılıyor).
- Oda sahibinin telefonu WebView'de çalışır; Node'dan daha yavaş olabilir. İşlem süresi burada ölçülenin birkaç katı
  olsa bile ağ gecikmesinin altında kalır.

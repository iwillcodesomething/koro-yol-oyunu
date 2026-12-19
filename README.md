# Yol Hikâyesi

Koro yolculukları, kamplar ve kalabalık gruplar için telefondan oynanan, Türkçe, çok oyunculu bir hikâye oyunu.
Netflix'in etkileşimli dizileri gibi dallanan bir hikâyeyi bütün otobüs (20–48 kişi) aynı anda oynar;
hikâyedeki adlar oyuncuların kendi adlarıdır. İnternet, hesap ya da bilgisayar gerekmez: oda bir telefonda açılır,
ötekiler o telefonun hotspot'una bağlanıp QR kodla tarayıcıdan katılır.

**APK (son tam sürüm):** https://github.com/iwillcodesomething/koro-yol-oyunu/releases/latest/download/yol-hikayesi.apk

## Nasıl oynanır

### Lobide

- Oda sahibi odayı açar, ekranda bir QR kod ve oda kodu çıkar. Herkes QR'ı okutup adını yazar.
- **Kişilik testi (isteğe bağlı, iki dakika):** 18 soru. Cevaplar seni 12 "yol tipi"nden birine yerleştirir.
  Tipin, sana özel gizli dileği, sahnelerde yalnız senin ekranında çıkan satırları ve finaldeki kapanışını belirler.
  Test telefonunda kalır; her oyundan sonra nasıl oynadığına bakıp biraz düzelir. Çözmeyen kurayla bir tip alır.
- **Koro defteri:** grubun bildiği sözler, huylar, anılar ve lakaplar ("Hadi kızılcık tınlatalım", "Faruk her mesaja
  emoji yapıştırır"). Oyun bunları sahnelere adlarla işler; yolun ortasında defterden bir "koro sahnesi" açılabilir.
  Defter odayı açan telefonda kalır ve oyundan oyuna büyür. Herkes kendi yazdıklarını ve kendisi hakkında yazılanları
  görüp kaldırabilir.
- Oda sahibi sahne sayısını seçer (5–12, varsayılan 8) ve oyunu başlatır.

### Her sahnede

Bir çizim, kısa bir anlatım ve bir karar. Kararın üç türü var:

- **Otobüs karar verir (grup):** herkes oy verir, çoğunluk kazanır. Çoğunlukla aynı seçen puan alır.
- **Kahraman karar verir:** o sahnenin kahramanı gizlice seçer, ötekiler onun ne seçeceğini tahmin eder.
  Bilen puan alır; kahraman da onu bilemeyen her kişi için puan alır. Doğru bilenlerden biri sonraki sahnenin kahramanı olur.
- **Kim olsun?:** ekranda altı aday çıkar (adı en az geçenler öne çıkar), en çok oyu alan hikâyenin yeni kahramanı olur.

Oy süresi 35 saniye; herkes bastıysa beklemeden sonuç gelir. Sonuç önce "oylar sayılıyor" diye bir an bekler, sonra açılır.

### Hikâye nasıl dallanır

- Seçenekler hikâyeye "bayrak" ekler ya da kaldırır (ör. "şoförle aramız iyi", "termos bitti"). Sonraki sahneler ve
  hikâyenin sonu bu bayraklara göre gelir. Verilen bir karar sonra adıyla geri döner: "3. sahnedeki karar geri döndü".
- Bazı seçeneklerin hemen ardından gelen bir devam sahnesi vardır. Son sahnedeki (doruk) bir kararın devamı varsa
  oyun bir sahne uzar: **bis**.
- İçerikte 97 sahne, 233 seçenek, 22 son ve 20 bayrak var; aynı kadroyla çıkabilecek hikâye sayısı lobide yazar.

### Gizli dilek ve final

- Her oyuncunun tipine göre gizli bir dileği vardır (ör. "konser kıyafetleri birbirine karışsın"). Seçeneklerde
  dileğine yarayanlar ve ters düşenler işaretlidir. Dilek tutarsa finalde +150 puan.
- Final: hikâyenin sonu, yolculuğun sahne sahne özeti, kimin dileğinin tuttuğu, sana özel "Senin yolculuğun" sayfası,
  puan sıralaması ve ödüller.

### Ek oyun: Şarkı Savaşı

Takımlar sırayla içinde ekrandaki kelime geçen bir şarkı söyler; söyleyemeyen takım yanar. Hakemler oy verir.

## Kurulum: telefonla, internetsiz (asıl yol)

1. **APK'yı oda açacak telefona kur (bir kez, internet varken):** yukarıdaki bağlantıyı telefonda aç, inen dosyayı aç.
   Android "bilinmeyen kaynaklardan yükleme" izni ister; tarayıcıya bir kez izin ver. Yeni sürümler eskisinin üzerine
   kurulur, kaldırmak gerekmez. Yalnızca oda açacak telefona kurmak yeterli; ötekiler tarayıcıdan oynar.
2. **Hotspot'u aç:** Ayarlar → Bağlantılar → Mobil Erişim Noktası (Samsung'da "Mobil Hotspot"). Mobil veri kapalı
   olabilir; oyun internet kullanmaz.
3. **Oda aç:** uygulamada adını yaz → "Bu telefonda oda aç". Lobide QR kod ve adres (ör. `192.168.43.1:8080`) çıkar.
   İlk seferde uygulama bildirim izni ister: oda açıkken bir bildirim görünür, odanın arka planda kapanmaması için.
4. **Ötekiler:** telefonlarını bu hotspot'a bağlar, kamerayla QR'ı okutur. Tarayıcıda oyun açılır, oda kodu hazır gelir;
   adını yazıp katılır. "İnternet yok" uyarısı çıkarsa "bağlı kal" demek yeterli.

### Bilmeniz gerekenler

- **Hotspot kaç kişi alır:** çoğu telefonun hotspot'u 10 ile 32 arası cihaza izin verir (hotspot ayarlarında
  "İzin verilen cihazlar" ya da "En fazla bağlantı" gibi bir kısım olur). Grup bundan büyükse: otobüsün Wi-Fi'ı
  varsa herkes ona bağlanır, oda sahibi de; hotspot gerekmez. Ya da cep tipi bir Wi-Fi router'a herkes bağlanır.
  İki ayrı hotspot birbirini görmez; o durumda iki ayrı oda açın.
- **Oda sahibinin telefonu:** oda açıkken uygulama bir bildirim gösterir ve arka planda çalışmayı sürdürür;
  ana ekrana dönmek ya da ekranı kapatmak odayı kapatmamalı. Yine de en sağlamı uygulamayı açık ve şarjda tutmaktır.
  Uygulamayı son uygulamalardan kaydırıp kapatmak odayı kapatır.
- **Bağlantısı kopan:** telefonu uyuyan ya da hotspot'tan düşen oyuncu, sayfa açık kaldıysa kendiliğinden geri döner;
  kapandıysa aynı telefondan QR'ı yeniden okutup katılır, kaldığı yerden devam eder.
- **Pil:** oda sahibinin telefonu hem hotspot hem sunucu olduğu için pili hızlı harcar; uzun yolda şarja takın.

### Sık sorunlar

- **QR okutunca sayfa açılmıyor:** telefon gerçekten oda sahibinin hotspot'una bağlı mı? Bazı telefonlar internetsiz
  Wi-Fi'dan kendiliğinden çıkar; Wi-Fi ayarlarında "otomatik yeniden bağlan"ı açın, uyarı çıkarsa ağda kalmayı seçin.
  Adres elle de yazılabilir (lobide yazan `192.168...` adresi).
- **Lobide adres görünmüyor:** hotspot'u oda açıldıktan sonra açtıysanız birkaç saniye bekleyin; adres kendiliğinden gelir.
- **Oyun takıldı gibi:** oda sahibinin telefonunda uygulamayı ön plana getirin. Oyun süre dolunca bir sonraki sahneye
  geçer, kimseyi beklemez.

## Kurulum: internet sunucusu (isteğe bağlı)

Herkes kendi internetinden katılacaksa oyun bir Node sunucusunda da çalışır. Veritabanı yoktur; odalar bellekte durur,
tek örnek yeter.

```bash
# Docker
docker build -t koro-yol-oyunu .
docker run -p 3000:3000 koro-yol-oyunu

# ya da Node 22 + pnpm 10
pnpm install
pnpm build
pnpm start          # http://localhost:3000
```

Render'da: "New Web Service" → bu repo → Docker (ya da `render.yaml` ile Blueprint). Ücretsiz plan boşta uyur;
yolculuktan önce adresi bir kez açın. Ayrıntılar ve ortam değişkenleri: [docs/KURULUM.md](docs/KURULUM.md).

## Geliştirme

```bash
pnpm install
pnpm dev            # arayüz http://localhost:5173, sunucu http://localhost:3000
```

| Klasör | İçerik |
| --- | --- |
| `content/` | Sahneler ve sonlar (`dizi.json`), kişilik testi, koro şablonları, Şarkı Savaşı kelimeleri |
| `packages/motor` | Oyun kuralları: sahne seçimi, kararlar, puanlar, kişilik, hikâye ağacı taraması |
| `packages/oda` | Oda durum makinesi; hem sunucuda hem oda sahibinin telefonunda aynı kod |
| `packages/protokol` | İstemci–sunucu mesajları ve taşımalar (Socket.IO, düz WebSocket, bellek) |
| `apps/istemci` | Telefon arayüzü (React) ve Android uygulaması (Capacitor; yerel sunucu Java'da) |
| `apps/sunucu` | İsteğe bağlı internet sunucusu |

Denetimler (GitHub Actions her itmede çalıştırır):

```bash
pnpm lint && pnpm typecheck
pnpm icerik:dogrula --rapor   # içerik şeması, şablonlar, tekrarlar
pnpm agac                     # hikâye ağacı: çıkmaz, kırık geçiş, erişilemeyen sahne ya da son var mı
pnpm test                     # birim ve sunucu testleri
pnpm bot && pnpm bot:yerel    # botlarla uçtan uca tam oyun
pnpm yuk --hizli              # 40 telefon, kötü hotspot: oy kaybı ve tutarsız durum var mı
pnpm tarayici                 # gerçek Chrome ile QR'dan katılıp oyunu bitirir (önce pnpm build)
```

Yeni sahne ya da son yazmak için: [docs/ICERIK-REHBERI.md](docs/ICERIK-REHBERI.md). Yazdıktan sonra
`pnpm icerik:dogrula` ve `pnpm agac` yeni dalın gerçekten oynanabildiğini denetler.
Yük testi sonuçları: [docs/YUK-TESTI.md](docs/YUK-TESTI.md). Tasarım kararları: [docs/KARARLAR.md](docs/KARARLAR.md).

### Sürüm çıkarma

`v1.2.3` gibi bir etiket itilince Actions imzalı tam sürüm APK'sını derler ve `docs/surumler/v1.2.3.md` notuyla
"latest" sürüm olarak yayınlar. Dallara yapılan itmeler ön sürüm (test) APK'sı üretir; latest bağlantısını değiştirmez.

## Lisans

Henüz bir lisans seçilmedi. Lisans dosyası eklenene kadar kod herkese açık okunabilir, ama yeniden kullanım hakları
tanımlı değildir.

# Kararlar

Belirsiz kalan yerlerde seçilen varsayımlar. Yeni karar en alta, tarihiyle.

## 2026-12-12 — V1

1. **Repo adı ve yeri:** `iwillcodesomething/koro-yol-oyunu`, özel (private). Oyunun adı şimdilik "Yol Hikâyesi".
2. **Paket yöneticisi ve dil:** pnpm workspaces + TypeScript 6.0 (typescript-eslint henüz 7'yi desteklemiyor).
3. **Paketler kaynak olarak tüketilir:** `packages/motor` ve `packages/protokol` derlenmez; `exports` doğrudan
   `src/index.ts`'yi gösterir. Vite, tsx, Vitest ve esbuild bunu doğrudan işler. Sunucu üretim için esbuild ile tek dosyaya paketlenir.
4. **Motor saf, dosya okuma ayrı:** Çekirdek motor ağdan ve dosya sisteminden bağımsız. İçeriği diskten okuyan yükleyici
   `@yol/motor/node` alt yolunda.
5. **PRNG:** `xmur3` ile metin tohumundan 32 bit tohum, `sfc32` üreteci. Her alt adım `rng.catal("etiket")` ile ayrı akış alır;
   böylece bir oyuncunun hamle sırası başka bir oyuncunun rastgeleliğini etkilemez.
6. **Gramer motoru:** Tracery benzeri, kütüphanesiz. Söz dizimi: `#havuz#`, `#havuz.ek#`, `{degisken}`, `{degisken.ek}`.
   Türkçe ekler ünlü uyumu ve sert ünsüz benzeşmesiyle hesaplanır. Özel adlara (oyuncu adları) kesme işareti konur:
   "Ayşe'ye", "Burak'tan". Özel adlarda ünsüz yumuşaması yapılmaz ("Burak'a").
7. **Hikâye bölümü uzunluğu:** Bir tur bölümü 3 yuvadan oluşur; olay çıkarsa bir yuvayı o alır, kalanlara hamle cümleleri girer.
   Her şablon 1–2 cümle olduğundan bölüm 3–6 cümle tutar (telefonda tek ekranda okunur; ilk denemede 10–12 cümle çok uzundu).
   8 kişide bir turda herkes metne giremez; metne giren hamleler, o ana kadar metinde en az görünen oyunculara öncelik verilerek
   seçilir. Tüm hamleler yine de "Bu turda olanlar" listesinde görünür.
8. **Hamle sonucu (V1):** Her hamle bağımsız çözülür: %70 başarı, %30 ters tepme. Karşılıklı hamleler V2'de.
9. **Puan:** Eylem başına içerikte tanımlı `etki` (yapana ve hedefe puan). Puan 0'ın altına düşmez.
   Gizli hedefini tamamlayan oyun sonunda +5 alır.
10. **Gizli hedefler makinece denetlenir:** Her hedefin içerikte bir `kosul` alanı var
    (`eylemKullan`, `farkliEylem`, `hedefOl`, `azHedefOl`, `farkliHedef`, `ayniHedef`, `basariliHamle`, `tersHamle`, `puanEsigi`).
11. **Tur sayısı:** Varsayılan 6, host 4–10 arası seçer.
12. **En az oyuncu:** 4 (botlar dahil). Host lobide bot ekleyebilir; böylece az kişiyle de denenebilir. En fazla 40 (V1'de 4–8 test edildi).
13. **Akış:** Lobi → Tanışma (karakter kartı, herkes "Hazırım" der ya da 45 sn) → Seçim (30 sn) → Hikâye (host "Sonraki tur"a basar) → … → Sonuç.
    Hikâye ekranında süre yok; herkes okusun diye ilerlemeyi host yönetir. Host düşerse hostluk bağlı başka bir oyuncuya geçer.
14. **Durum gönderimi (V1):** Her değişiklikte her oyuncuya kendine özel tam görünüm gönderilir (8 kişide birkaç KB).
    Yalnızca fark gönderimi V4'te, 40 kişilik odalarla birlikte.
15. **Süre:** Sunucu mutlak saat yerine `kalanMs` gönderir; telefon saatleri arasındaki fark sorun olmaz.
16. **Yeniden bağlanma (V1):** Oyuncu kimliği ve oda kodu localStorage'da. Sayfa yenilenince aynı karakterle geri döner.
    Seçim süresinde dönmeyen oyuncu için süre bitince rastgele hamle yapılır. 2 dk kuralı ve bot devri V2'de.
17. **Yer tutucu görsel:** Sahne etiketlerinden (duygu, zaman) renk geçişi + sahneye özel emojiler + basit SVG zemin;
    duyguya göre CSS efekt katmanı (yağmur, konfeti, duman, yıldız).
18. **Küfür filtresi:** Küçük bir kök listesi, Türkçe harf normalizasyonu (ı→i, ş→s, rakam→harf) ile ad parçalarında arama.
    Liste `packages/oda/src/kufur.ts` içinde; içerik değil, güvenlik kodu olduğu için.
19. **Oda kodu alfabesi:** Karışabilecek harfler yok: `ABCDEFGHJKLMNPRSTUVYZ`.
20. **Sunucu portu:** `PORT` ortam değişkeni, varsayılan 3000. Süreler test için `SECIM_SURESI_MS`, `TANISMA_SURESI_MS`, `BOT_GECIKME_MS` ile kısaltılabilir.
21. **Aynı ad:** Aynı adla ikinci kişi girerse reddedilmez, adının sonuna numara eklenir ("Ayşe 2").
22. **Ad filtresi kapsamı:** Küfürlerin yanında "salak", "aptal", "gerizekalı" gibi hafif hakaretler de ad olarak kabul edilmez.
23. **Otomatik test istemcisi:** `apps/sunucu/test/otomatik-oyuncu.ts` gerçek bir telefon gibi Socket.IO ile bağlanır;
    hem sunucu testleri hem `pnpm bot` bunu kullanır.
24. **Android APK:** İstemci Capacitor 8 ile sarılır (`apps/istemci/android`, proje repoda). APK GitHub Actions'ta derlenir ve
    her derleme bir GitHub Release olur; `releases/latest/download/yol-hikayesi.apk` hep en yenisini indirir.
25. **Test imza anahtarı repoda (karar 64 ile geçersiz):** `apps/istemci/android/app/yol-test.keystore` yalnızca test APK'ları içindir; sabit olduğu için
    yeni APK eskisinin üzerine kurulur. Play Store'a çıkarken yeni bir anahtar üretilip GitHub secret olarak saklanmalı.
26. **Sunucu adresi:** Web sürümü kendisini sunan sunucuya bağlanır. APK varsayılan olarak internete bağlanmaz (karar 28);
    ayarlardan bir internet sunucusu adresi girilirse o da kullanılabilir.
27. **Barındırma:** Render ücretsiz web servisi (Docker). Bilgisayarsız kurulabildiği ve WebSocket desteklediği için seçildi.
    Tek örnek çalışmalı; uyuma süresi yolculuk öncesi bir kez açılarak aşılır. Karar 28'den sonra isteğe bağlı.
28. **Oda sahibinin telefonu sunucu:** Ekrem barındırma kurmak istemedi ve otobüste internet zayıf. APK'da "Bu telefonda oda aç"
    sunucuyu telefonda başlatır; arkadaşlar hotspot'a (ya da aynı Wi-Fi'a) bağlanıp QR kodu okutur ve tarayıcıdan katılır.
    Hesap, internet ve kurulum gerekmez.
29. **Ağ kısmı Java'da, oyun mantığı WebView'de:** Android eklentisi `YerelSunucu` (NanoHTTPD 2.3.1 + WebSocket) web dosyalarını
    sunar ve `/ws` mesajlarını WebView'e taşır. Oyun mantığı Node sunucusuyla aynı TypeScript kodu (`packages/oda`) olarak
    WebView'de çalışır. nodejs-mobile yerine bu seçildi: APK küçük kalır (~4 MB), tek kod tabanı, ek çalışma zamanı yok.
30. **Ortak oda çekirdeği `packages/oda`:** `OdaYoneticisi` taşımadan bağımsızdır; Socket.IO sunucusu, telefondaki sunucu ve
    testler aynı kodu kullanır. Socket.IO'ya bağımlı değildir.
31. **Yerel protokol:** Düz WebSocket + JSON. İstemci → `{ad, veri?, ack?}`, sunucu → `{ad, veri}` ya da `{ack, veri}`.
    Socket.IO'nun telefonda yeniden yazılmasından kaçınmak için. İstemcide `HafifSoket` (yeniden bağlanan) ve oda sahibinin
    kendi ekranı için `BellekTasima` var; ekranlar aynı `soket` nesnesini kullanır, altındaki taşıma değişir.
32. **Telefondan sunulan sayfa uygulama değildir:** Java sunucusu `index.html`'e `window.YOL_YEREL=1` ekler; sayfa bunu görünce
    aynı adresteki `/ws`'ye bağlanır ve "oda aç" düğmesini göstermez.
33. **Uygulama `http://localhost` şemasında:** WebView'in yerel ağdaki `ws://` adreslerine karışık içerik engeline takılmadan
    bağlanabilmesi için (`androidScheme: http`, `usesCleartextTraffic`).
34. **Ekran açık, uygulama önde:** Oda açılınca ekran kapanmaz (FLAG_KEEP_SCREEN_ON). Arka plan servisi (foreground service)
    henüz yok: oda sahibi uygulamadan çıkarsa Android süreci durdurabilir ve oda kapanır. Gerçek telefon denemesine göre V2'de eklenebilir.
35. **Port:** 8080'den başlar, doluysa 8090'a kadar sıradakini dener. Adres listesinde hotspot arayüzü (ap/swlan) önce gelir.
36. **İkinci deneme: hikâye oyunundan parti oyununa.** Ekrem V1'i "aşırı sıkıcı, fazla yapay zekâ" buldu. Makinenin yazdığı
    uzun paragrafları okumak eğlenceli değil; otobüste insanları güldüren şey arkadaşlarının yazdığı cevap. Bu yüzden
    gramer motoru, kartlar, gizli hedefler ve senaryolar kaldırıldı. Yerine üç kısa tur türü: Boşluğu doldur,
    Kim yapar?, Kim yazdı?. Hikâye fikri "yol defteri" olarak kaldı: her turun kazananı bir satır yazar, finalde okunur.
37. **Tasarım dili "gece otobüsü".** frontend-design skill'iyle seçildi. Tek imza öğesi kehribar LED hat tabelası
    (durak adı, geri sayım). Gerisi sakin: lacivert gece, krem bilet kâğıdı (cevaplar), kırmızı mühür (oylar),
    yeşil (puan). Yazı tipleri Bungee (tabela) ve Rubik (metin), latin-ext alt kümeleriyle paket içinde; internet gerekmez.
38. **Hız:** yazma 35 sn, oylama 15 sn, sonuç 9 sn; herkes bitirince faz hemen biter, oda sahibi beklemeden geçebilir.
    Kalabalık odada her oyuncuya en çok 8 cevap gösterilir (kendi cevabı hariç), cevaplar herkese eşit sıklıkta düşer.
39. **Puan:** oy başına 100, durağın en iyisine +100, kalabalığı okuyana +50, yazanı bilene +100, yazar kandırdığı
    herkes için +50, son durak iki kat. Cevap 3'ten az gelirse "muavin" doldurur, onun puanı kimseye yazılmaz.
40. **Ses ve titreşim telefonda üretilir:** WebAudio ile kısa sentez sesler (tık, gönder, mühür, son saniyeler, korna,
    açılış, kazanma). Ses dosyası ya da harici servis yok. Üstteki düğmeyle kapatılır; hareket azaltma ayarına uyulur.
41. **Skill'ler repoda:** anthropics/skills deposundan `frontend-design` ve `webapp-testing` `.claude/skills/` altına
    kondu (Apache 2.0, kaynak commit `KAYNAK.txt`'te). Tarayıcı denemesi CI'da gerçek Chrome ile çalışır ve her ekranın
    görüntüsünü yükler.
42. **Üçüncü deneme: yazı oyunu yerine sesli oyun.** apk-5 de beğenilmedi. Araştırma (`ARASTIRMA.md`): 20–40 kişide
    tutan oyunlar gizli rol (Kurt adam, Spyfall, Undercover) ve takım oyunları; otobüste ortak ekran yok, ortak alan
    insanların sesi. Telefon yalnızca gizli kart, sayaç ve oy pusulası. 36–41'deki tur türleri ve yol defteri kaldırıldı.
43. **Hain Kim kuralları:** masa başına hain sayısı ≤6 kişide 1, ≤11'de 2, üstünde 3. Masalar 3 kişiden küçük kalmaz,
    en çok 4 masa; masalar farklı kelime alır (otobüste yan yana, birbirini duyar). Puan: haine oy veren köylüye 100,
    kaçan haine 250, yakalanıp kelimeyi bilen haine 150. En çok oy alanlar suçlanır (sınırdaki eşitler dahil); ama
    hain sayısının iki katından fazla kişi eşit kalırsa masa karar verememiş sayılır ve hain kaçar. İpucu süresi uzun (100 sn) çünkü konuşarak oynanır; herkes
    "hazırım" deyince biter.
44. **Şarkı Savaşı kuralları:** sırası gelen takım 15 sn içinde söyleyip "Söyledik"e basar, diğer takımlar 7 sn içinde
    hakemlik eder (çoğunluk sayılmaz derse yanar). En çok 3 tur dönülür, sonra ayakta kalanlar paylaşır. El türleri
    sırayla kelime ve mırıldan, son el her zaman kelime ve iki kat. Puan: geçen dize takıma 20, söyleyene 20; kelimede
    ayakta kalan son takıma 100; mırıldanınca bilinen şarkı takıma 50, mırıldanana 50.
45. **Aynı kişi üst üste hain olmaz:** bir oyunda hain olmuş kişi, başka aday varken yeniden seçilmez; herkes bir kez
    olunca liste sıfırlanır.
46. **Tasarım dili "oyun masası".** Koyu zemin, her takımın kendi rengi, kalın basılan düğmeler (alt gölge basınca
    çöker), Bungee başlıklar. Hain kırmızı ve siyah kart, köylü krem kâğıt, mırıldan pembe. El anonsları ve açılışlar
    tam ekran, takım rengiyle dolar. Hareket kısa ve çıkış eğrili; hareket azaltma ayarına uyulur.
47. **Geri bildirim üç kanaldan:** titreşim tutana, ekran bakana, ses odaya. Nadir olay daha büyük tepki alır
    (hain açılışında davul, şampiyonda final sesi). Sesler kısık; üstteki düğmeyle kapanır.
48. **Skill'ler:** araştırmada bulunanlardan oyun hissi, tasarım, hareket, ses ve Türkçe metin için yedi skill daha
    eklendi (`.claude/skills/KAYNAK.txt`). Dış kaynaklı oldukları için betikleri çalıştırılmaz.
49. **Hain Kim kaldırıldı, kopya yok.** apk-8'deki Hain Kim var olan bir oyuna ("Imposter Who") fazla benziyordu.
    Var olan bir oyunun adı, kuralı ya da görünümü alınmaz. 43, 45 ve 46'daki Hain Kim'e ait kısımlar geçersiz.
50. **Dördüncü deneme: Ekrem'in ilk fikri, sesli ve kısa.** Herkes bir karakter (unvan + huy, yüksek sesle okunur) ve
    gizli görev alır. Her bölüm herkes gizlice birine iyilik, ortaklık ya da kazık seçer; hamleler aynı anda çözülür ve
    bütün telefonlarda birlikte açılır. Hikâye satırları içerikten seçilir, adlarla doldurulur; sahneye özel satır bir
    oyunda bir kez kullanılır, sonra genel satırlara düşülür. Öne çıkan 2–4 olay herkese, kalanı sahiplerine gösterilir.
51. **Çözüm ve puan:** karşılıklı ortaklık ittifak (+40/+40), karşılıklı iyilik/ortaklık dostluk (+30/+30), iyiliğe
    kazık ihanet (yapan +50, yiyen −20), karşılıklı kazık (−10/−10), tek yönlü kazık (+30/−20), tek yönlü iyilik
    (+10/+20), karşılıksız ortaklık teklifi (0/+10). Kazık yiyene o bölüm başka biri iyilik yaptıysa kazık "kurtarıldı" olur (kazıkçı −10, kurtaran +15).
    Gizli görev tutarsa +60. Kürsüde inanılırsa +20, inanılmazsa −30. Son bölüm iki kat.
52. **Ters köşeler:** ilk bölüm her zaman Pazarlık (+20 sn konuşma), son bölüm her zaman Son bölüm; aradakiler
    Çifte kazık, Bayram, Herkesin gözü üstünde, Kura, İfşa, İntikam saati arasından tekrarsız. İntikam için kimse
    kazık yememişse Çifte kazık gelir.
53. **Kürsü:** bölümün sanığı önce ihanet eden, yoksa en çok kazık atan, yoksa karşılıklı kazıkçılardan biri. Sanık
    sesli savunur; diğerleri ilk 8 saniye oy veremez (önce dinlesinler), sonra "İnandım / İnanmadım". Eşitlikte inanılır.
54. **Süreler:** tanışma 45 sn, anons 4 sn, hamle 35 sn, açılış 16 sn, kürsü 30 sn, karar 4,5 sn. Herkes hazırsa erken biter.
55. **Takımlı hikâye:** takım puanı üyelerin puanı artı moladan gelen puan. Ortadaki mırıldan molasında bilinen
    şarkı takıma yalnız 15 (hikâye puanlarını ezmesin). Mırıldanda iki "Bildiler" arası en az 2,5 sn.
56. **Görseller:** sahneler 12 yer etiketine bağlı özgün SVG çizimler (kalın çizgi, düz renk, gece paleti, küçük
    döngüsel hareketler). Emoji görsel yerine kullanılmaz.
57. **Beşinci deneme: oyuncular kendisi.** apk-10'un unvanları, gizli görevleri, kazık ve kürsüsü kaldırıldı (50–55
    geçersiz). Karakterler oyuncuların kendisi; hikâye grubun birbiri hakkındaki cevaplarından yazılır (`docs/KONSEPT.md`).
58. **Soru türleri ve puan:** kim, sırala, herkes. Kim: doğru tahmin 100, kaptana bilen başına 50 (en çok 250).
    Sırala: bir numarayı bilen 100, ilk üçten birini bilen 40, kaptana tam bilen başına 50. Herkes: en çok oyu alanı
    seçen 100. İlk durak her zaman herkes sorusu; sırala en az 4 kişilik otobüste ve iki kez üst üste gelmez. Son durak iki kat.
59. **Kaptan:** ilk durağın kaptanı rastgele, sonra her durağın yıldızı (kaptanın seçtiği ya da en çok oy alan)
    sonraki kaptan olur; ama aynı kişi üst üste kaptan olmaz ve kaptanlık sayısı en az olanın bir fazlasını geçmez.
60. **Otobüsler:** 12 kişiden kalabalıkta ceil(n/12) otobüs (en çok 4, her biri en az 3 kişi). Otobüs puanı kişi
    başı ortalama. Takım sayısını hikâyede oda sahibi seçmez.
61. **Ses:** oyun ağızdan oynanır ama zorla ses çıkartan anlar yok ("şimdi şarkı söyle" gibi). Kaptan soruyu sesli
    okur; tartışma kendiliğinden olur. Telefon sesleri kısık ve az.
62. **Arayüz:** her ekran 100dvh içinde; sayfa hiç kaymaz. Büyüyen parça (kişi ızgarası, sonuç, final sayfası)
    kalan alanı alır, yazılar dvh'ye göre küçülür. Koyu düz zemin, tek sarı vurgu, gölge ve gradyan yok, emoji süsü
    yok, oyuncular baş harfli yuvarlak. Hikâye satırları serif, arayüz Rubik. Bungee kaldırıldı. Tarayıcı denemesi
    her görüntüde taşmayı denetler ve taşma varsa CI'ı düşürür.
63. **Final sayfalı:** önce otobüsün hikâyesi durak durak, en son sonuç; ileri geri düğmeyle. 40 kişide de sığsın
    diye sonuçta ilk beş ve oyuncunun kendi sırası gösterilir.
64. **Depo herkese açık, anahtar parolayla şifreli.** Ekrem Actions bütçesi bitince depoyu herkese açtı (2026-12-15).
    Eski `yol-test.keystore` ve şifresi git geçmişinde görünür kalır; o anahtar artık hiçbir APK'yı imzalamaz.
    Parolayı Ekrem belirler ve `KEYSTORE_PAROLA` Actions secret'ına kendisi yazar; parola hiçbir yere yazılmaz.
    İlk APK derlemesi CI'da yeni bir PKCS12 anahtar (takma ad `yol`) üretir, bu parolayla şifreler
    (openssl AES-256-CBC, PBKDF2 600.000 tur) ve `apps/istemci/android/imza/yol.keystore.enc` olarak dala ekler;
    sonraki derlemeler onu çözüp aynı anahtarla imzalar. Secret yoksa ya da parola tutmazsa APK işi açık bir hatayla durur.
    Parola değişirse ya da kaybolursa şifreli dosya silinir, yeni anahtar üretilir ve uygulamayı bir kez silip kurmak gerekir.
    Anahtar değiştiği için eski APK'yı (apk-10 ve öncesi) bir kez silip yenisini kurmak gerekir.
65. **Altıncı deneme: dallanan hikâye.** Ekrem Netflix'in interaktif dizileri gibi bir hikâye istedi, 20–40 kişi
    aynı anda. Kaptan, durak soruları, tanışma ve otobüslere bölme kaldırıldı (57–60 geçersiz). İçerik `content/dizi.json`:
    sahneler, bayraklar, sonlar (`docs/KONSEPT.md`, `docs/ICERIK-REHBERI.md`).
66. **Karar türleri ve puan:** grup (çoğunlukta olan 50), kahraman (doğru tahmin 100; kahramana bilemeyen başına 20,
    en çok 200), kim (kazanana oy veren 50, seçilen 100). Son sahne iki kat. Sıra: iki kim dışı karardan sonra kim,
    kahramandan sonra grup, kimden sonra kahraman; ağırlıklı kura ile.
67. **Kalabalıkta herkes:** tek hikâye, en çok 48 kişi. Yan karakterler, kim adayları ve `{y}` adı en az geçenlerden;
    kahraman kararını bilenlerden adı en az geçen sahneyi devralır. Her anlatım ve sonuç satırında en az bir ad.
68. **Dallanma:** bayrak koşulu tutan sahne 12 kat, devam sahnesi doğrudan gelir; son, açık bayraklara en çok uyan.
    Lobideki olası hikâye sayısı koşulsuz sahnelerden ve ad yerleşimlerinden hesaplanan alt sınırdır.
69. **Süreler:** karar 35 sn, sonuç 14 sn; herkes seçince erken biter, oda sahibi geçebilir. Geç gelen hemen oy verir.
70. **Yedinci sürüm: kişilik testi ve gizli dilek.** 18 soru, 6 eksen, 12 yol tipi (`content/kisilik.json`). Tip,
    ortalaması çıkarılmış eksen puanının tiplere yön benzerliğiyle bulunur. Cevaplar oyuncunun telefonunda
    (`yol-profil`) kalır, `oyuncu:profil` ile odaya gider; soruların üçte ikisi cevaplıysa test sayılır, yoksa tip
    kurayla. Gizli dilek tipin dilek listesinden, az verilen ve açılması kolay bayrak öne; son bayraklara göre tutar,
    +150 puan, sıralamadan önce eklenir.
71. **Oyundan öğrenme:** finalde çoğunluk/azınlık, kahramanlık ve doğru tahmin sayısından eksenlere ±1'e kadar
    düzeltme çıkar; istemci bunu oyun kimliğiyle bir kez profile ekler (her eksen en çok ±6).
72. **Koronun defteri:** söz, huy, anı, lakap; en çok 120 harf, kişi başı 60, toplam 3000. Telefon modunda bütün odalar
    aynı defteri kullanır ve defter `localStorage`'da (`yol-defter`) kalır; Node sunucusunda her oda kendi defteriyle
    başlar. Kaydı yazan, adı geçen (söz ya da lakap sahibi, metinde adı geçen) ve oda sahibi kaldırır. Küfür süzgeci
    uygulanır.
73. **Defterin oyuna girişi:** koro sahnesi dışındaki sahnelerin %45'ine bir satır (söz, huy, anı); odadakilerden söz
    eden ve az kullanılan önce. Bölümün ikinci yarısında, koşulsuz bir yol sahnesinin yerine bir kez koro sahnesi
    (kim kararı). Lakap, anlatımda adın önüne %35 olasılıkla. Her kaydın kullanım sayısı tutulur.
74. **Kararların dönüşü:** açılan her bayrak için kararı veren ve seçenek saklanır; o bayrağın koşul olduğu sahne
    gelince hatırlatma satırı çıkar, finaldeki sahne sayfasında da görünür. Bayrak açan ya da kapatan kararda sonuç
    "Bu karar hatırlanacak" der.
75. **Sonuç bekletmesi ve çizimler:** sonuç istemcide 1,7 sn "oylar sayılıyor" ile bekletilir (hareket azaltma açıksa
    hemen). 31 çizim; bir önceki sahneyle aynı çizimdeki sahnenin ağırlığı ×0,1, bölümde kullanılmış çizim ×0,4,
    dileğe dokunan sahne ×2,5.
76. **Hikâye ağacı taraması (`pnpm agac`, CI'da):** 5–9 sahnelik oyunlar için açık bayrak kümeleri bit maskesiyle
    kesin taranır ("gelmiş sahne gelmez" kuralı gevşetilir, yani erişilemez bulunan dal gerçekten erişilemez); 10–12
    sahne ve gerçek ağırlıklar 8 uzunluk × 2000 oyunluk benzetimle denenir. Erişilemeyen sahne/seçenek/son, kırık
    devam geçişi, çıkmaz durum, işe yaramayan bayrak ve hiç tutamayan dilek CI'ı durdurur.
77. **Bis sahnesi:** doruktaki bir seçeneğin devamı varsa oyun bir sahne uzar (toplam +1, en çok bir kez). Önceden
    bu 4 devam sahnesi hiç oynanamıyordu. Son yol adımında devamı olan sahne seçilmez (başka sahne varsa), çünkü
    yol devamı doruğa taşınamaz; benzetimde kaybolan devam oranı %35'ten %0'a indi.
78. **"Herkes Yerinde" sonu:** "Her Şey Yolunda" ile aynı koşulu aldı (dört kötü bayrağın hiçbiri açık değil);
    ikisi eşit öncelikte, kurayla biri gelir. Önceden koşulsuz olduğu için hiç seçilemiyordu.
79. **Yayın toplama:** oda durum değişikliklerini en sık 120 ms'de bir yayınlar (`yayinAraligiMs`, telefonda ve
    internet sunucusunda); faz ya da sahne değişikliği beklemeden gider. 40 kişi aynı anda bastığında 40 × 40 görünüm
    yerine birkaç yayın gider: yük testinde telefon başına veri 2,7 MB'tan 1,3 MB'a, onay p50'si 1 sn'den 0,4 sn'ye indi.
80. **Yük testi (`pnpm yuk`, CI'da 40 kişi):** yerel sunucu protokolü, gecikmeli ve kopan WebSocket'lerle
    20/40/48 kişi; kabul edilip sayılmayan oy ya da telefonlar arasında farklı sonuç CI'ı durdurur. Sonuçlar docs/YUK-TESTI.md.
81. **Arka planda oda:** oda açılınca ön plan servisi (kalıcı bildirim, kısmi uyanıklık ve Wi-Fi kilidi), WebView'in
    görünmezken de "önemli" sayılması ve saniyelik "tik". Tik, süresi geçmiş faz zamanlayıcısını çalıştırır
    (`OdaYoneticisi.zamanKontrol`), WebView arka planda zamanlayıcıları yavaşlatsa da oyun akar. Gerçek telefonda denenmedi.
82. **Tam sürüm:** `v*` etiketi imzalı release APK'sı derler ve latest olarak yayınlar; dal itmeleri ön sürüm.

# Araştırma: hangi grup oyunları tutuyor ve neden

Tarih: 2026-12-12. Üçüncü denemeden önce yapıldı. İkinci deneme (Quiplash benzeri yaz/oyla oyunu,
apk-5) Ekrem tarafından "berbat" bulundu; ilki "aşırı sıkıcı, fazla yapay zekâ" bulunmuştu.

## Kısa sonuç

1. Quiplash formatı bu ortam için yapısal olarak yanlıştı. Komedisi ortak TV ekranındaki toplu
   açılıştan gelir; Jackbox bile 8 oyuncuyla sınırlar. Ortak ekransız, 20-40 kişilik, sallanan
   otobüste okuma ve yazma ağırlıklı bir döngü sıkıcıdır ve mide bulandırır (RAC anketi: araba
   tutmasında okuma %61).
2. Büyük grupta tutan oyunlar ya takım (Codenames, Herd Mentality) ya da gizli roldür (Vampir
   Köylü, Among Us, 2025'te TikTok'ta viral olan Imposter). Kişi sayısı artınca bozulmazlar.
3. Otobüste herkesin aynı anda duyabildiği tek ortak "ekran" ses. Koro zaten şarkı söylüyor;
   Song Wars otobüs oyunu olarak öneriliyor, Hitster müziğin kuşaklar arası ortak zemin olduğunu
   gösteriyor.
4. Telefon sahne değil, kart olmalı: gizli kelimeyi gösterir, süreyi ve puanı tutar, sonra kenara
   konur. Ortak anlarda bütün telefonlar aynı anda yanar ve titrer.
5. "Yapay zekâ" hissini kıran şey gruba özel içerik: grubun kendi eklediği kelimeler, koro
   hayatından kelimeler. Şakayı oyuncu yapar, oyun sahneyi kurar.

## Seçilen konsept: iki mod, takımlı

- **Hain Kim** (ana mod): herkes gizli kelimeyi görür, hainler görmez. Herkes sırayla tek kelime
  ipucu söyler (sesli, telefona yazı yok), sonra telefondan oy. Bütün telefonlar aynı anda açılır.
  Yakalanan hain kelimeyi tahmin ederse yine puan alır. 10 kişiden kalabalıkta masalar paralel
  oynar. Kimse elenmez.
- **Şarkı Savaşı**: takımlar sırayla, ekrandaki kelimenin geçtiği bir şarkıdan bir dize söyler;
  diğer takımlar telefondan geçerli/geçersiz oy verir. Söyleyemeyen o kelimeden düşer, sonuncu
  kalan kazanır. Ardından "Mırıldan" turu: her takımdan biri ekrandaki şarkıyı ağzı kapalı
  mırıldanır, takımı bilmeye çalışır.
- Ortak kurallar: ekranda en fazla birkaç dev kelime, yazmak yalnız lobide (kendi kelimelerini
  ekleme), tur 1-2 dakika, puan her zaman görünür, hata komik, geç katılan hemen girer.

## Skill araştırması

Taranan yerler: anthropics/skills, awesome-claude-skills türü listeler, GitHub araması (oyun
tasarımı, oyun hissi, animasyon, ses, Türkçe metin, mizah). Kurulanlar ve nedenleri
`.claude/skills/KAYNAK.txt` dosyasında. Uygulanan başlıca kurallar:

- Geri bildirim kanalları: titreşim yalnız telefonu tutanı, ekran bakanı, ses bütün otobüsü
  etkiler. Büyük anlar en az iki kanala çıkar. Tepki nadirlikle büyür: tık < onay < doğru < tur
  sonu < kazanan. Puan bir anda değişmez, sayarak artar.
- Animasyon: `cubic-bezier(0.23,1,0.32,1)`, ease-in yok, `transition: all` yok, basınca
  `scale(0.97)`, girişte `scale(0.95)` ve saydamlıktan.
- Ses: tek AudioContext, düşük kazanç, sık dokunuşta ses yok, sessize alma düğmesi.
- Türkçe metin: çıplak emir kipli düğmeler ("Başla"), uzun tire yok, "-ınız" yok, üçlü kalıp yok.

## Ayrıntılı oyun araştırması (kaynaklarıyla)


### 0. Kısa teşhis: önceki oyun neden "berbat / çok sıkıcı / çok yapay zeka" oldu
(Çıkarım, aşağıdaki kanıtlara dayanarak)
1. Quiplash'ın komedisinin yarısı ortak ekranda, TV programı gibi zamanlanmış "açılış" anından gelir. Jackbox tasarımcısı Allard Laban oyunlarını "pasif ve aktif medyanın garip bir karışımı" diye anlatıyor; herkes aynı anda aynı cevabı görür ve aynı anda güler (https://builtin.com/media-gaming/jackbox-games-design-party-pack). Ortak ekran yokken herkes cevabı kendi telefonunda tek başına okur ve ortak kahkaha anı kaybolur.
2. Jackbox bile Quiplash'ı 3-8 oyuncuyla sınırlıyor; 8'in üstündekiler yalnızca seyirci olarak oy verir (https://www.jackboxgames.com/the-ultimate-guide-to-player-counts-in-each-jackbox-game/). 20-40 kişiyle her turda onlarca yazılı cevap okumak, oy vermek ve beklemek gerekir.
3. Yazı yazmak ve okumak, hareket halindeki araçta mide bulantısının bir numaralı nedeni. RAC anketinde araba tutmasının nedeni olarak %61 okumayı, %50 telefon veya tablet kullanmayı gösterdi (https://uk.news.yahoo.com/car-sickness-affects-nearly-one-five-road-users-reading-main-cause-094851963.html).
4. Quiplash'ta mizahı oyun değil oyuncular üretir. Jackbox CEO'su bile ofisteki komik insanlar yüzünden "yanlış pozitif" aldıklarını söylüyor (https://www.pcgamer.com/games/is-the-game-funny-or-just-the-players-jackbox-ceo-says-they-get-a-lot-of-false-positives-with-a-staff-of-comedy-writers/). Bir eleştirel inceleme "komik olma baskısının" stres yarattığını ve hazır/yedek cevapların hiç komik olmadığını yazıyor (https://mechanicsofmagic.com/?p=27318).
5. "Yapay zeka gibi" hissi: Jackbox'a göre iyi prompt komik kelimeler, saçma öncüller ve gerçekten merak edilen sorular içerir, gruba özel olunca daha da iyi olur (https://www.jackboxgames.com/the-science-of-creating-a-quiplash-prompt/). Jenerik, "güvenli" ve gruba hiç dokunmayan promptlar tam tersini yapar. Shut Up & Sit Down, Cards Against Humanity'yi "şaka Lego'su" diye eleştiriyor: şakayı kutu yazmış, oyuncunun değil, bu yüzden çabuk eskiyor. İyi mizah oyunlarında kart sadece başlangıç noktasıdır, şakanın sahibi oyuncudur (https://www.shutupandsitdown.com/review-cards-against-humanity).
6. Tek tip etkileşim: yaz, oku, oy ver, tekrarla. Fiziksel, sesli ya da sosyal bir an yok. Steam yorumlarında da Quiplash için "birkaç oturumdan sonra angarya oluyor" ve "tekrarlayan promptlar" şikayeti var (https://vaporlens.app/app/351510/quiplash.md).

Sonuç: Sorun prompt kalitesinde değil, formatın kendisinde. Ortak ekransız, yazıya dayalı, 8'den büyük grupta ve sallanan otobüste Quiplash döngüsü yapısal olarak yanlış seçim.

### 1. Oyun oyun analiz

### Jackbox (Quiplash, Fibbage, Drawful, Trivia Murder Party)
- Ölçek: 2020 sonunda 200 milyon oyuncu hedefi; pandemi döneminde satışlar önceki yılın %1000'ine çıktı (https://www.dualshockers.com/jackbox-games-200-million-players-bloomberg-report/).
- Tasarım ölçütü "kahkahaya kadar geçen süre". Quiplash için bu süre "neredeyse sıfır"; serinin en popüler oyunu (https://www.nintendolife.com/features/time-to-laughter-is-like-zero-jackbox-games-ceo-on-quiplash-t-shirts-and-10-years-of-party-packs).
- Her an tek bir iş istenir; oyuncu "aynı anda birçok şeyi idare ediyormuş" gibi hissetmemeli. Telefonun güçlü yanı herkese özel bilgi verebilmesi; Push the Button gibi gizli rol oyunları bu yüzden mümkün (https://builtin.com/media-gaming/jackbox-games-design-party-pack).
- Drawful aslında çizimli bir Fibbage (aynı kaynak). Fibbage açılışları için tasarımcı Mark Bilder: "insanlar genelde gülüp konuşuyor, yarısı duyulmuyor bile" (https://www.player2.net.au/2023/10/the-jackbox-party-pack-10-the-pax-aus-interview/). Hedeflenen şey zaten oda gürültüsü.
- Hata yapmanın kendisi eğlenceli. Quixort için: "insanlar batırınca çok komik oluyor"; Do-Do-Re-Mi (müzik oyunu) için: "çoğu zaman berbat, evet" (aynı kaynak).
- Şikayetler: yalnızca host'un ekranı oyunu tam gösteriyor, telefonun pili bitiyor, oyun komik arkadaş grubuna bağımlı (https://steamcommunity.com/app/351510/discussions/0/523890046876385558, vaporlens).
- Duygusal anlar: arkadaşın cevabının ekranda açılması, "bunu kim yazdı" diye bağırmak, Trivia Murder Party'de ölüm mini oyunlarının paniği.

### Gartic Phone / Telestrations (çizim zinciri)
- Mekanik: cümle yaz, sonraki kişi çiz, sonraki tahmin etsin, böyle devam. Komedi sondaki toplu açılıştan, yani "Perili Ev"in "yüzme takımı"na dönüşmesinden gelir (https://www.meeplelikeus.co.uk/telestrations-2009/).
- Az oyuncuyla zayıf: 4 kişiyle "pek oynamaya değmez", en iyisi 8 (aynı kaynak). Telestrations'ın 12 kişilik versiyonu var; BGG 2010 En İyi Parti Oyunu ödülünü aldı (https://en.wikipedia.org/wiki/Telestrations).
- Gartic Phone 2020'de yayınlandı, yayıncılar sayesinde yayıldı (https://knowyourmeme.com/editorials/what-is-gartic-phone-and-why-do-streamers-love-it-the-multiplayer-drawing-game-explained).
- Otobüse uygunluk (çıkarım): çizmek ekrana bakmayı gerektirir ama okumaktan kısadır. Asıl sorun final açılışı. Ortak ekran yoksa herkes kendi zincirini kendi telefonunda görür ve ortak kahkaha bölünür. Zincirin sahibi zinciri sesli okuyup telefonu sağa sola gösterirse işe yarayabilir.

### Among Us / Vampir Köylü (Mafia, Werewolf)
- Mafia'yı 1986/87'de Moskova Devlet Üniversitesi'nde psikoloji öğrencisi Dmitry Davidoff yarattı. Oyun yurtlara ve yaz kamplarına yayıldı. Temel fikir: "bilgili azınlık, bilgisiz çoğunluğa karşı" (https://en.wikipedia.org/wiki/Mafia_(party_game)). The Traitors bu formatın TV uyarlaması; İngiltere 4. sezon finalini 9,6 milyon kişi izledi (https://www.thepinknews.com/2026/01/26/the-traitors-social-experiment-soviet-1980s).
- Among Us: Steam'de eşzamanlı 388.385 oyuncu, Google Play'de Eylül 2020'de 100 milyonu aşan indirme (https://www.pcgamer.com/how-among-us-became-so-popular); SuperData'ya göre 2020'de yarım milyar ile 1 milyar arası oyuncu (https://www.gamesradar.com/among-us-gained-almost-half-a-billion-players-in-2020).
- Büyük gruba ölçeklenir: bir çalışmaya göre dengeli oyun için mafya sayısı toplam oyuncu sayısının kareköküyle orantılı olmalı (Wikipedia, aynı kaynak).
- Şikayetler: elenen oyuncu sessizce oturur, moderatör oynayamaz, ilk gün oylaması bilgisizdir (https://www.eblong.com/zarf/werewolf.html). Çözümler: Blood on the Clocktower'da ölü oyuncu konuşmaya devam eder ve son bir oy hakkı vardır; 5-20 oyuncu destekler, Kickstarter'da 570 bin dolar topladı (https://en.wikipedia.org/wiki/Blood_on_the_Clocktower). Resistance/Avalon'da kimse elenmez (https://en.wikipedia.org/wiki/The_Resistance_(game)).
- Türkiye: Vampir Köylü, arkadaşlar toplanınca "ilk akla gelen" grup oyunu olarak anlatılıyor; minimum 4 kişi, kalabalıkta 2 veya daha fazla vampir (https://www.webtekno.com/vampir-koylu-nasil-oynanir-dijital-versiyonlari-h121433.html). ShiftDelete ofiste oynadı (https://shiftdelete.net/sdn-ofisinde-vampir-koylu-oynadik?amp=1).
- Duygusal anlar: suçlama, yalan, "biliyordum!" anı, ihanetin ortaya çıkışı, toplu histeri.

### Imposter / Kelime Casusu / Undercover / Spyfall
- 2025'te TikTok'ta viral oldu. Tek telefon elden ele dolaşır, herkes rolünü gizlice görür; biri hariç herkes aynı kelimeyi alır, sırayla tek kelimelik ipucu verilir (https://thetab.com/2025/09/22/heres-how-to-start-the-iconic-imposter-game-all-the-girlies-are-playing-on-tiktok-rn).
- Neden bağımlılık yaptı: kurallar saniyeler içinde anlaşılıyor; şaşkınlık, parmakla gösterme, masumiyet iddiası ve "biliyordum!" anı 30-60 saniyelik kliplere sığıyor; belirsiz ipuçları tartışma doğuruyor. Kalabalık grupta birden fazla hain ve gruba özel iç şaka kelimeleri öneriliyor (https://blogs.tuni.fi/playlab/game-related-media/guess-betray-repeat-how-word-impostor-became-last-months-most-addictive-guessing-game/).
- Türkçe "Casus Oyunu" uygulamaları mevcut (https://apps.apple.com/us/app/casus-oyunu/id6450989434).
- Spyfall: en iyisi 4-8 kişi. Zayıf yanları: tekrar oynandıkça hep aynı "güvenli" sorular, iyi soru sormak beceri istiyor, tereddüt eğlenceyi öldürüyor (https://www.meeplelikeus.co.uk/spyfall-2014/).

### Codenames / Wavelength / Just One / Herd Mentality (takım ve uyum oyunları)
- Codenames: 16 milyonun üzerinde satış, çevrimiçi versiyonu pandemide ayda yaklaşık 10 milyon oyuncu; online odalarda takım başına 32 kişiden fazla olabiliyor (https://coopboardgames.com/statistics/codenames/). İki takım olduğu için kişi sayısı büyüse de çalışır; herkes aynı anda düşünür.
- Wavelength: 2-12 kişi, iki takım; ekipmansız sözlü versiyonu 2024'te TikTok trendi oldu (https://en.wikipedia.org/wiki/Wavelength_(game)).
- Just One: 2019 Spiel des Jahres ödülünü aldı, 3-7 kişi, kooperatif; aynı ipucunu yazanların ipuçları elenir (https://en.wikipedia.org/wiki/Just_One_(board_game)).
- Herd Mentality: 4-20 kişi; amaç çoğunlukla aynı cevabı vermek, tek farklı kalan "pembe ineği" alır (https://en.wikipedia.org/wiki/Herd_Mentality_(party_game)). Kalabalıkta da tek kelimelik cevaplar okunabilir kalır.

### Heads Up! / Tabu / Anlat Bakalım / Sessiz Sinema / Monikers
- Heads Up! 2014'te ABD'de en çok indirilen ücretli iPhone uygulaması oldu ve Minecraft'ı geçti (https://www.inkl.com/news/heads-up-beats-minecraft-as-top-paid-iphone-app-in-2014). Telefon "kart" ve "zamanlayıcı" görevi görür; komediyi anlatan ve bağıran insanlar üretir.
- Türkiye'de Anlat Bakalım (Tabu tarzı) ve Sessiz Sinema uygulamaları var; çevrimdışı çalışıyor ve takım bazlı (https://apps.apple.com/us/app/-/id1554445030).
- Monikers (benim bilgim; zatu sayfası açılmadı): aynı kart destesi üç turda oynanır. Önce serbest anlatım, sonra tek kelime, sonra sadece hareket. İlk turlarda doğan iç şakalar sonraki turlarda geri dönüş (callback) olarak patlar. Shut Up & Sit Down onu "çok, çok komik" diye öneriyor (https://www.shutupandsitdown.com/review-cards-against-humanity).

### Müzik: Hitster, Song Wars
- Hitster 2023 ve 2024'te Hollanda'nın en çok satan oyunu oldu; 2,5 milyondan fazla uygulama indirmesi var; müzik bilgisi gerektirmiyor ve nesiller arası çalışıyor (https://www.peopleofplay.com/blog/jumbo-groups-hitster-a-fast-paced-music-driven-party-game).
- Song Wars, otobüs gezisi oyunu olarak öneriliyor: şapkadan bir kelime çek, ayağa kalk, o kelimenin geçtiği bir şarkı dizesi söyle; diğerleri yardım eder. Otobüsün enerjisini yükseltiyor (https://www.canr.msu.edu/news/bus_trip_activities_what_groups_can_do_as_the_wheels_on_the_bus_go_round_an). Türkiye'de "kelime ver, şarkı söyle" oyunu yaygın bilinir (benim bilgim, kaynak bulamadım).

### Kahoot (büyük grup referansı)
- 10 milyardan fazla (tekil olmayan) katılımcı (https://kahoot.com/press/2023/11/09/kahoot-reaches-10-billion-participants-before-exciting-new-chapter/). Ancak tamamen ortak ekrana dayanıyor; telefon sadece renkli buton.
- NTNU çalışmasına göre katılımın en güçlü etkeni puanlar: nabzının arttığını hisseden öğrenci oranı puanlarla %68-69, puansız %32-39; ses ise anlamlı fark yaratmadı (https://folk.idi.ntnu.no/alfw/publications/ECGBL2016-Effect_of_points_and_audio_in_Kahoot.pdf). Yani skor, sıralama ve zaman baskısı heyecan yaratıyor.

### 2. Ortak ilkeler

Büyük grupta tutan oyunlar:
- Takımlar veya gizli rol (bilgili azınlık-bilgisiz çoğunluk) kullanır. Codenames, Wavelength ve Mafia kişi sayısı büyüdükçe bozulmaz, takım büyür.
- Herkes aynı anda bir şey yapar; sıra beklemek yoktur. Codenames için "herkes aynı anda düşünüyor" denmesinin nedeni bu.
- Tek eylem, tek kelime, tek dakika. Jackbox'ın "tek iş" kuralı.
- Komediyi ve dramı oyuncular üretir, oyun sadece sahne kurar (Shut Up & Sit Down, Jackbox CEO'su).
- Gruba özel içerik: iç şaka kelimeleri (tuni.fi Imposter varyantları, Jackbox'ın bekarlığa veda paketi).
- Fiziksel, sesli an: bağırmak, işaret etmek, ayağa kalkmak, şarkı söylemek (Song Wars, Heads Up, Sessiz Sinema).
- Hata komik olmalı, cezalandırıcı değil (Jackbox: "batırınca komik").
- Puan ve skor tablosu heyecan katar (Kahoot çalışması).
- Kimse elenip oturmamalı (Clocktower, Resistance).

Sıkıcı, yavaş ve "yapay zeka yapımı" hissettiren şeyler:
- Jenerik, gruba dokunmayan, "güvenli" promptlar. Herkese uyan ama kimseye özel olmayan, kutunun yazdığı şaka.
- Çok okuma ve yazma; özellikle telefonda uzun metin.
- Bekleme: 40 cevabın toplanmasını veya oylamanın bitmesini beklemek.
- Düşük etki: sadece "beğen" butonuna basmak.
- Komik olma baskısı ve isimsizlik (mechanicsofmagic).
- Riskin, ihanetin ve sırrın olmaması.
- Her turun aynı olması; tırmanış ve final olmaması.

### 3. Ortak ekransız, sadece telefon ve otobüs için

Kanıt ve çıkarım:
- Telefon sahne değil, KART olmalı: gizli rol ve kelime dağıtır (Imposter, Spyfall uygulamaları, Jackbox'ın "her oyuncuya özel bilgi" vurgusu), zamanlayıcı ve skor tutar (Heads Up, Anlat Bakalım), şarkı çalar (Hitster). Sonra cep telefonu kenara konur ve oyun yüz yüze, sesli oynanır. Bu yüzden ortak ekran gerekmez.
- Ortak an için tüm telefonların AYNI ANDA tepki vermesi kullanılabilir: hepsi kırmızı yanar, titrer, ses çalar. Bu, ortak ekranın yerini kısmen tutar (çıkarım).
- Mide bulantısı: uzun okuma ve yazmadan kaçın (RAC: okuma %61, telefon %50). Ekranda 1-3 büyük kelime, büyük butonlar ve titreşim olsun; yazma neredeyse sıfır olmalı.
- Otobüs düzeni (çıkarım): herkes öne bakıyor, yan ve arka koltuklarla konuşabiliyor ama bütün otobüsü göremiyor. Doğal takımlar: sağ ve sol sıra, ön ve arka yarı, 2+2 koltuk kümeleri (4-8 kişilik "masa"). Bütün otobüsün duyabildiği tek ortak kanal ses: bağırmak, şarkı söylemek, otobüste varsa mikrofon.
- Koroya özel: partiler (soprano, alto, tenor, bas) hazır takımlardır ve hepsi şarkı söyleyebilir. Şarkı otobüste herkesin aynı anda duyabildiği tek "ekran"dır (çıkarım).
- Aralıklı dikkat: tur başına 1-3 dakika olsun, oyuna geç katılan biri hemen girebilsin (Clocktower'daki Traveller fikri).
- Ses ve gürültü: Jackbox bile açılışların gürültüde kaybolduğunu söylüyor. Kimin kazandığını telefonda göster, sesli okumaya güvenme.
- Pil: Steam'deki şikayetlerde pil bitiyor. Ekran çoğu zaman kapalı kalabilmeli.

### 4. Üç konsept (sıralı)

### 1) ŞARKI SAVAŞI: partiler (S/A/T/B) veya otobüs yarıları arasında düello
Döngü:
- Host telefonu bütün telefonlara aynı anda tek bir kelime gönderir ("yağmur", "anne", "İstanbul"); ekranda dev yazı ve 10 saniyelik geri sayım olur.
- Sırası gelen takım o kelimenin geçtiği bir şarkıdan en az bir dize söylemek zorundadır. Diğer takımların telefonlarında "geçerli / geçersiz" oyu çıkar. Söyleyemeyen takım can kaybeder ve sıra sonraki takıma geçer. Aynı şarkı tekrar edilemez.
- Tırmanış: 1. tur kelime; 2. tur kategori ("80'ler", "türkü", "koroda söylediğimiz parça"); 3. tur "Mırıldan": sadece bir kişinin telefonunda şarkı adı çıkar, o kişi ağzı kapalı mırıldanır, kendi takımı bilmeye çalışır; 4. tur "Çalma": bir takım şarkıyı tamamlayamazsa rakibi devam ettirip puanı çalabilir.
Neden 1. sırada: bütün otobüsün duyabildiği tek ortak kanal ses ve koro zaten şarkı söylüyor. Song Wars otobüs oyunu olarak öneriliyor (MSU), Hitster'ın başarısı müziğin nesiller arası ortak zemin olduğunu gösteriyor. Okuma neredeyse sıfır, 4 kişiden 40 kişiye kadar takım büyütülerek ölçeklenir, internet gerektirmez (kelime listesi). Riskler: birkaç baskın ses öne çıkabilir (çözüm: her turda takımdan rastgele bir "solist" seçilsin, telefonu titresin); "zaten app'siz oynuyoruz" denebilir. App'in katkısı adil sıra, zamanlayıcı, can ve skor, çalma kuralı ve tırmanan tur yapısı.

### 2) HAİN KİM: Imposter ve Vampir Köylü karışımı, kümeli ölçekleme
Döngü:
- Telefon herkese gizli kelimeyi gösterir: "İstanbul"; 1-3 hain ise "Ankara" ya da boş ekran görür. Ekrana bakıp kapatırsın.
- Herkes sırayla TEK kelimelik ipucunu sesli söyler, telefona hiçbir şey yazılmaz. 2 tur ipucundan sonra herkes telefonda bir kişiye dokunarak oy verir.
- Bütün telefonlar aynı anda açılışı yapar: hainin adı ve kırmızı ekran, titreşim. Yakalanan hain kelimeyi tahmin ederse puanı yine de kapar.
- Ölçekleme: 4-10 kişi tek masa. 11-40 kişide otobüs 6-8 kişilik koltuk kümelerine bölünür ve kümeler paralel oynar (aynı kelime çifti); en hızlı yakalayan küme puan alır. Final turunda bütün otobüs tek oyun oynar; hain sayısı yaklaşık oyuncu sayısının karekökü kadar olur (Mafia dengesi), ipuçları bağırılarak verilir.
- Elenme yok: yanlış suçlanan oyuncu oyundan çıkmaz, sonraki turda "şüpheli" rozeti alır.
- İçerik: kelimelerin bir kısmı yolculuktan önce grubun kendisi tarafından eklenir (hocalar, parçalar, koro olayları). Komediyi böyle grup üretir.
Neden: 2025'in kanıtlanmış viral formatı, doğuştan sadece telefonla oynanıyor, ihanet/açılış/"biliyordum!" anları var, Türkiye'de Vampir Köylü kültürü zaten oturmuş. Risk: 40 kişide tek masa yavaş kalır; bu yüzden kümeler şart.

### 3) ANLAT, TEK KELİME, SESSİZ: Monikers ve Heads Up tarzı paralel takım koşusu
Döngü:
- Oyun başında herkes telefona 3 isim yazar: arkadaşlar, hocalar, şarkılar, ünlüler. Grubun kendi destesi oluşur ve oyundaki tek yazma anı budur.
- Takımlar koltuk kümeleridir. Her takımda sırayla biri "anlatıcı" olur; telefonu kartı gösterir, 45 saniye boyunca anlatır, takım bağırarak tahmin eder, anlatıcı ✓ veya pas'a basar. Bütün takımlar AYNI ANDA oynar ve otobüs kaos halinde bağırır.
- Aynı deste 3 turda tekrar oynanır: 1) serbest anlatım, 2) tek kelime, 3) sessiz sinema veya mırıldanma. İlk turda doğan iç şakalar 3. turda geri döner.
- Host telefonu turlar arasında canlı skoru herkese gösterir.
Neden: Heads Up formatı kanıtlanmış (2014'te 1 numaralı ücretli uygulama), Türkiye'de Tabu ve Sessiz Sinema kültürü var, içerik grubun kendisinden geliyor ve paralel oynandığı için bekleme yok. Risk: koltukta oturarak sessiz sinema sınırlı kalır (çözüm: 3. tur mırıldanma veya tek bir hareket olsun); paralel takımlar birbirinin şakasını göremez.

### 5. Uygulama notları (çıkarım)
- Oturum akışı önerisi: Şarkı Savaşı ile ısınma (10 dk) → Hain Kim (15-20 dk) → Anlat/Tek Kelime/Sessiz finali.
- Ekranda en fazla 3 kelime, büyük font, titreşimle bildirim; yazmak sadece kurulumda.
- Skor ve sıralama her zaman görünsün (Kahoot bulgusu).
- Gruba özel deste özelliği en önemli "yapay zeka hissini kırma" aracı.
- Host'un oyunu sesli yönetebileceği bir "sunucu ekranı" olsun (kısa replikler; Jackbox'ın TV programı hissini insan sunucu versin).

# Yol Hikâyesi: kavram

_2026-12-15. Altıncı sürüm. Ekrem'in isteği: "Netflix'in interaktif dizileri gibi, ama tek kişi değil, bir seferde
20–40 kişinin oynadığı oyun. Gerekirse trilyon adet senaryo ve olasılık."_

## Tek cümle

Otobüsteki herkesin kendi adıyla oynadığı, her sahnede telefonlardan verilen kararlarla dallanan bir yolculuk dizisi.
Hikâye herkesin ekranında aynı anda ilerler. Kararı bazen bütün otobüs verir, bazen otobüsün seçtiği kahraman verir
ve ötekiler onun ne yapacağını tahmin eder.

## Neden böyle

- **Netflix gibi:** sahne açılır, karar anı gelir, sayaç işler, seçim hikâyenin yönünü değiştirir. Her karar
  sonraki sahneleri ve sonu etkiler (bayraklar ve devam sahneleri).
- **Kalabalık için:** 40 kişi tek bir hikâyeyi birlikte yaşar. Her sahnede herkesin telefonunda bir iş vardır:
  oy vermek, birini seçmek ya da kahramanın kararını tahmin etmek. Kimse seyirci kalmaz.
- **Oyuncular kendisi:** hikâyedeki adlar oyuncuların adları. Kahramanı otobüs seçer; ötekiler de anlatımda geçer.
  Oyun adı az geçenleri öne çıkarır, böylece sonunda herkes hikâyede yer almış olur.
- **Ses kendiliğinden:** sonuç ekranında oy dağılımı ve azınlıkta kalanlar görünür; tartışma bundan doğar.
  Zorla "şimdi bağırın" yok.

## Akış

1. **Lobi:** oda sahibi odayı açar, herkes QR ile girer. Oda sahibi bölüm uzunluğunu seçer (5–12 sahne,
   varsayılan 8). Lobide bu oda için olası hikâye sayısı yazar.
2. **Sahne:** üstte sahnenin çizimi ve yeri, altında iki üç cümlelik anlatım, en altta karar ve sayaç (35 sn).
   - **Grup kararı:** herkes iki ya da üç seçenekten birine basar. Çoğunluk kazanır; eşitlikte kura.
   - **Kahraman kararı:** o anki kahraman tek başına seçer. Herkes onun ne seçeceğini tahmin eder. Bilenlerden
     adı hikâyede en az geçen sahneyi devralır; kalabalıkta herkes sırayla öne çıkar.
   - **Kim kararı:** "Haritayı kime verelim?" gibi bir soru, ekranda 6 aday (adı en az geçenler öncelikli).
     En çok oyu alan hikâyenin yeni kahramanı olur.
   Herkes seçince ya da süre bitince sahne kapanır.
3. **Sonuç:** seçilen yol, oy dağılımı (çubuklar), sonucun hikâye satırı. Kahraman kararında kahramanın seçimi ve
   onu bilenler. Oda sahibi "Sonraki sahne" der ya da 14 sn sonra sonraki sahne gelir.
4. **Final:** önce hikâyenin sonu (açık bayraklara göre seçilir), sonra hikâye sahne sahne okunur (çizim, iki satır
   ve verilen karar), en sonda puan sırası ve ödüller.

## Dallanma

- **Bayraklar:** her seçenek hikâyeye bayrak koyabilir ya da kaldırabilir (örn. `nota-kayip`, `sofor-kizgin`).
  Sahnelerin ve sonların koşulları bayraklara bakar; oyun uygun sahneler arasından seçer ve açık bayraklara bağlanan
  sahneleri öne alır. Böylece verilen bir karar birkaç sahne sonra geri döner.
- **Devam sahneleri:** bir seçenek doğrudan kendi devamına gidebilir ("Kestirmeden git" → "Kestirmede kayıp").
- **Sonlar:** en çok bayrağı tutan son seçilir; hiçbiri tutmazsa koşulsuz sonlardan biri.
- **Bölümler:** ilk sahne açılış, son sahne doruk, aradakiler yol sahneleri.

## Olasılık sayısı

Bir oyunun metni şunlarla belirlenir: hangi sahnelerin hangi sırayla geldiği, her sahnenin hangi anlatımla açıldığı,
her kararın sonucu, adı geçen oyuncular ve son. Lobi bu sayıyı oyuncu sayısına göre hesaplar ve yazar. 20 kişilik
bir otobüste sayı trilyonları geçer; aynı kişilerle oynanan iki oyunun aynı çıkma ihtimali pratikte sıfırdır.
`pnpm icerik:dogrula --rapor` hesabı ve sahne dizisi tekrar ölçümünü gösterir.

## Puan ve ödüller

| Durum | Puan |
| --- | --- |
| Grup kararında çoğunlukla aynı seçim | 50 |
| Kahramanın seçimini doğru tahmin | 100 |
| Kahraman: onu bilemeyen her kişi için | 20 (en çok 200) |
| Kim kararında seçilen kişiye oy | 50 |
| Kim kararında seçilen kişi | 100 |

Son sahne iki kat sayılır. Ödüller: Kahin (en çok doğru tahmin), Muhalif (en çok azınlıkta kalan),
Sürpriz kahraman (en az tahmin edilen kahraman), Hikâyenin yıldızı (adı en çok geçen),
Otobüsün sesi (en çok çoğunlukla aynı seçen).

## Örnek: 6 kişi, ilk üç sahne

Oyuncular: Ayşe, Burak, Cemre, Deniz, Ece, Fatih. Kura ile ilk kahraman Deniz.

**Sahne 1, Otogar, grup kararı.** "Otobüs kalkmak üzere. Şoför son kez sayıyor: biri eksik. Burak'ın yanındaki koltuk
boş, üstünde bir nota çantası duruyor." Soru: "Ne yapalım?" Seçenekler: "Bekleyelim" / "Yola çıkalım".
4 kişi "Yola çıkalım" dedi, Ece ile Fatih "Bekleyelim". Sonuç satırı: "Otobüs kalktı. Ece camdan koşan birini gördü,
ama kimseye söylemedi." Bayrak: `biri-kaldi`. Ayşe, Burak, Cemre, Deniz +50.

**Sahne 2, Otoyol, kim kararı (koşul: biri-kaldi).** "Telefon titriyor: geride kalan arıyor. Biri açmalı."
Soru: "Telefonu kim açsın?" 3 oy Cemre'ye. Sonuç satırı: "Cemre telefonu açtı, 'Neredesin?' dedi.
Karşıdan 'Arkanızdayım' cevabı geldi." Cemre yeni kahraman, ona oy verenler +50, Cemre +100.

**Sahne 3, Mola yeri, kahraman kararı.** "Cemre arkadaki minibüsü gördü." Soru: "Cemre ne yapar?"
Cemre gizlice "Şoföre söyler" seçti; ötekiler tahmin etti. Bilen Ayşe ile Fatih +100, bilemeyen her kişi için
Cemre +20.

## Ekran kuralları (değişmedi)

- Her ekran telefona sığar, sayfa kaymaz (100dvh). Gerçek Chrome denemesi her ekranı iki boyda denetler.
- Koyu düz zemin, tek vurgu rengi, gölge ve gradyan yok, emoji süsü yok.
- Anlatım satırları serif, arayüz düz yazı.
- Dış API yok; bütün içerik `content/dizi.json` içinde, oda telefonda açılır.

## Ek oyunlar

Şarkı Savaşı lobide ek oyun olarak kalır. Sıralama, tabu ve köy tipi oyunlar sonra ek seçenek olabilir.

## Eksikler

_2026-12-15. Ekrem: "güzel ama bi şeyler eksik gibi hissettiriyor". Oyunu 20 kişilik bir otobüste, 8 sahnelik bir
bölüm oynanıyormuş gibi baştan sona gözden geçirdim. Aşağıdakiler bulduklarım; hangilerinin yapılacağı Ekrem'in
cevabından sonra seçilecek._

1. **Oyuncunun hikâyede kendine ait bir şeyi yok.** 20 kişiden biri için 8 sahne şöyle geçer: grup sahnesinde
   herkesle aynı düğmeye basar, kahraman sahnesinde tahmin eder, kim sahnesinde birine oy verir. Telefonundaki iş
   ile yanındakinin işi hep aynı. Adı anlatımda bir iki kez geçer, ama o satır onun yaptığı bir şeyden doğmaz; adı
   "en az geçen" olduğu için seçilir. Kendi kaderi, gizli derdi ya da kazanmak istediği bir son yok. Bu yüzden
   oyun "benim hikâyem" değil, "otobüsün hikâyesi" gibi hissettiriyor.
2. **Kararlar sonra adıyla geri dönmüyor.** 31 sahne önceki bir karara bağlı açılıyor (ör. kestirme seçildiyse
   traktör sahnesi), ama sahne bunu söylemiyor: "3. sahnede kestirmeyi siz seçtiniz" gibi bir hatırlatma yok.
   Oyuncu, seçiminin hikâyeyi değiştirdiğini fark etmiyor; dallanma arka planda kalıyor. Netflix hissini veren şey
   tam bu "bunu sen yaptın" anı. Ayrıca bazı bayrakların hiç karşılığı yok: gec-kaldik, priz-nobeti, radyo-bizde,
   termos-bitti, yer-kavgasi hiçbir sonu etkilemiyor; prova-atlandi hiçbir sahneyi açmıyor.
3. **Açıklanma anında gerilim yok.** Süre bitince sonuç tek seferde ekrana düşüyor: çubuklar, kazanan, satır. Kahraman
   sahnesinde "kahraman ne seçti?" sorusunun cevabı bir saniye bile bekletilmiyor. Otobüsün birlikte "aaa" dediği an
   bu bekleyişten çıkar; şu an çıkmıyor. Karar ekranında da kimin neye bastığı, oyların nasıl gittiği görünmüyor.
4. **Görseller tekrar ediyor.** 86 sahneye 12 çizim düşüyor. "otobus" çizimi 27 sahnede kullanılıyor; 8 sahnelik
   bölümde aynı resim üç dört kez gelir. Sahneler yazıda farklı, gözde aynı.
5. **Final herkese aynı.** Son 2–3 satır ve bir sahne özeti. Oyuncuya özel bir kapanış yok ("Ayşe bu yolculukta
   üç kez azınlıkta kaldı, haritayı iki kez kaybetti"). Ödüller puandan çıkıyor, hikâyede yaptığı şeyden değil.

Yapılabilecekler, etkisine göre:

- **Gizli dilek (1 ve 5):** oyun başında her oyuncunun telefonuna yalnız kendisinin gördüğü bir dilek gelir
  ("Yolculuk sonunda şoför koroya kırgın olsun"). Karar ekranında dileğine yarayan ya da ters düşen seçenek ona
  özel işaretlenir; kahraman olmasa da kendi derdi için oy verir, tartışır. Finalde dilekler açılır: kim neyi
  istedi, kimin dileği oldu.
- **"Bu karar hatırlanacak" (2):** bir seçim bayrak açınca sonuç ekranında yazar; o bayrağın açtığı sahne gelince
  üstte "3. sahnede otobüs kestirmeyi seçti" satırı çıkar, finalde de görünür. Karşılığı olmayan bayraklara sahne
  ya da son bağlanır.
- **Sahneli açıklama (3):** sonuç önce "oylar sayılıyor" ile açılır, çubuklar dolar, kazanan bir buçuk saniye
  sonra gelir; kahraman sahnesinde önce "kahraman ne seçti?" yazar.
- **Görsel çeşitliliği (4):** çizim sayısını 12'den en az 30'a çıkarmak; aynı bölümde aynı çizimin iki kez
  gelmemesi.
- **Kişisel final (5):** her oyuncuya kendi telefonunda iki satırlık bir kapanış.

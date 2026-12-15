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

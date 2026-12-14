# Yol Hikâyesi: oyuncuların kendisiyle (14 Aralık 2026)

Ekrem apk-10'u beğenmedi (fikir, akış, metinler, arayüz). Ana fikir onun ilk fikri olarak kalıyor:
herkes bir karakter, aralarındaki etkileşimler görselli bir hikâye yazıyor, oyunlar neredeyse hiç tekrar etmiyor.
Ekrem'in seçimi: **karakterler oyuncuların kendisi.** Uydurma unvan, gizli görev, kazık puanı yok.

## Tek cümle
Otobüs yolculuğunun hikâyesi durak durak yazılır; her durakta grup birbiri hakkında bir soruya cevap verir,
cevap hikâyede o kişinin başına gelen olur, o kişi de hikâyenin devamını seçer.

## Bir durak (yaklaşık bir dakika)
1. **Sahne:** yer çizimi ve tek satırlık giriş. "Gece 02.10. Otobüs Bolu Dağı'nda durdu."
2. **Soru, grubun kendisi hakkında.** Üç türü var:
   - **Kim?** Kaptan gizlice bir kişi seçer ("Sizce ilk kim panik yapar?"), diğerleri kaptanın kimi seçtiğini tahmin eder.
   - **Sırala:** Kaptan ilk üçü sıralar ("Otelde tek oda kaldı. Kim hak eder?"), diğerleri birinciyi tahmin eder.
   - **Herkes:** Herkes gizlice birini seçer ("Gece yanına kimi oturtursun?"), en çok seçilen hikâyeye girer.
3. **Açılış:** bütün telefonlar aynı anda açılır. Seçilen kişinin adı büyük, hikâye satırı altında.
   Bilenler puan alır. Konuşma burada kendiliğinden çıkar: "Neden ben?!"
4. **Seçilenin hamlesi:** seçilen kişi hikâyenin devamını iki seçenekten seçer, bazen yanına birini de alır
   ("Şoföre gitti, yanına Ekrem'i aldı"). Bu satır da hikâyeye girer.
5. Seçilen kişi bir sonraki durağın **kaptanı** olur. Seçen seçilir, intikam fırsatı doğar.

## Hikâye nasıl yazılır
- Her durak üç satır bırakır: giriş, cevap satırı, hamle satırı. Hepsi elle yazılmış, kısa, adlarla.
- Oyun başında herkes tek bir soruya kısa cevap yazar: "Çantanda hep olan bir şey?" Cevaplar hikâyede
  o kişinin eşyası olarak geçer ("Selin çantasından çekirdek çıkardı"). Geçmek serbest.
- Duraklar bir yolculuk sırası izler: kalkış → yol → varış. Hikâye bir yolculuk gibi okunur.

## Görsel
Her durağın yeri için özgün çizim (otobüs, yol, mola, benzinlik, otel, prova, sahne, yemek, şehir, doğa, kar, pazar).
Açılışta seçilen kişinin adı çizimin üstüne etiket olarak düşer. Finalde hikâye durak durak, çizimiyle okunur.

## Neden tekrar etmez
- 36 durak, her birinde birden çok soru, giriş ve hamle seçeneği. Bir oyun 8 durak seçer, soru türleri karışır.
- Seçimleri oyuncular yapar, adlar ve eşyalar her grupta farklıdır.
- İçerik denetimi: rastgele iki oyunun aynı durak setine düşme oranı %1'in altında olmalı (CI'da ölçülür).

## Sesli ama zorlamasız
Telefon yalnızca soruyu ve seçimi taşır. Konuşma, sorunun grubun kendisi hakkında olmasından çıkar:
tahmin ederken tartışılır, açılışta itiraz edilir. "Şimdi bağır", "şarkı söyle" gibi zorlama yok.
Şarkı Savaşı lobide ayrı bir ek oyun olarak kalır; hikâyenin içine girmez.

## Kalabalık
3–40 kişi. 12 kişiden kalabalıksa oda sahibi otobüsü 2–4 gruba böler: her grup kendi kaptanıyla kendi hikâyesini
yazar, sahneler ve sorular ortaktır, puan tablosu tektir.

## Puan
- Kim?: kaptanın seçtiğini bilen 100. Kaptan her bilen için 50 (en çok 250).
- Sırala: birinciyi bilen 100, ilk üçten birini bilen 40. Kaptan her tam bilen için 50.
- Herkes: en çok seçileni seçen 100.
- Son durak iki kat.
- Final ödülleri: Otobüsün dilinde (en çok seçilen), Herkesi tanıyan (en çok bilen), Açık kitap
  (kaptanken en çok bilinen), Kapalı kutu (kaptanken en az bilinen).

## Örnek: 6 kişi (Ekrem, Selin, Murat, Ayşe, Can, Zeynep)
Başta herkes yazdı: Selin "çekirdek", Murat "powerbank", Ekrem "nota defteri".

**Durak 1, Kalkış. Herkes**
> Saat 23.40. Otobüs okulun önünden kalktı. Arkada bir poşet hışırdıyor.
> Soru: Bu gece yanına kimi oturtursun?

Herkes gizlice seçer. Açılış: Selin (3 oy). Telefonlarda:
> Selin'in yanı üç kişiye söz verilmiş. Koltuk tek.

Selin'e iki seçenek gelir: "Cam kenarını kaptı" / "Birini yanına çağırdı". İkinciyi seçer, Ekrem'i seçer:
> Selin, Ekrem'i yanına çağırdı. Diğer ikisi arkada küstü.

Selin'i seçen üç kişi 100 puan alır. Selin bir sonraki durağın kaptanı.

**Durak 2, Yol. Kim?** Kaptan: Selin
> Gece 02.10. Otobüs Bolu Dağı'nda durdu. Şoför "beş dakika" dedi.
> Soru (herkese): Sizce ilk kim "biz burada mı kalacağız" der?

Selin gizlice Murat'ı seçer. Diğerleri Selin'in kimi seçtiğini tahmin eder; otobüste tartışma başlar.
Açılış: MURAT. Ayşe ile Can bildi (+100), Selin iki bilen için +100.
> Murat otuz saniye dayandı. Sonra "biz burada mı kalacağız" dedi.

Murat'a seçenekler: "Powerbank'ini çıkardı" / "Şoföre gitti". Birinciyi seçer:
> Murat çantasından powerbank çıkardı. Yarım otobüs kablosuna bağlandı.

Murat bir sonraki durağın kaptanı.

**Final:** Yolun hikâyesi durak durak çizimleriyle okunur, sonra sıralama ve dört ödül.

## Yeni sürümün arayüz kuralları
- Hiçbir ekran kaymaz. Her ekran telefonun boyuna sığar; içerik eklendikçe aşağı itilmez, yeri baştan ayrılır.
- Bir ekranda tek iş: ya seç, ya bekle, ya oku.
- Sade görünüm: koyu düz zemin, tek vurgu rengi, düz kartlar. Emoji süsü, parlama, damga, degrade yok.
- Hikâye satırları kitap yazısıyla (serif), arayüz düz yazıyla. Satırlar en fazla iki-üç kısa cümle.
- Kişiler baş harfli yuvarlakla gösterilir. İsim ızgarası kalabalıkta küçülür ama kaymaz.
- Hareket az ve tek seferlik: açılışta ad belirir, o kadar.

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
    Liste `apps/sunucu/src/kufur.ts` içinde; içerik değil, güvenlik kodu olduğu için.
19. **Oda kodu alfabesi:** Karışabilecek harfler yok: `ABCDEFGHJKLMNPRSTUVYZ`.
20. **Sunucu portu:** `PORT` ortam değişkeni, varsayılan 3000. Süreler test için `SECIM_SURESI_MS`, `TANISMA_SURESI_MS`, `BOT_GECIKME_MS` ile kısaltılabilir.
21. **Aynı ad:** Aynı adla ikinci kişi girerse reddedilmez, adının sonuna numara eklenir ("Ayşe 2").
22. **Ad filtresi kapsamı:** Küfürlerin yanında "salak", "aptal", "gerizekalı" gibi hafif hakaretler de ad olarak kabul edilmez.
23. **Otomatik test istemcisi:** `apps/sunucu/test/otomatik-oyuncu.ts` gerçek bir telefon gibi Socket.IO ile bağlanır;
    hem sunucu testleri hem `pnpm bot` bunu kullanır.
24. **Android APK:** İstemci Capacitor 8 ile sarılır (`apps/istemci/android`, proje repoda). APK GitHub Actions'ta derlenir ve
    her derleme bir GitHub Release olur; `releases/latest/download/yol-hikayesi.apk` hep en yenisini indirir.
25. **Test imza anahtarı repoda:** `apps/istemci/android/app/yol-test.keystore` yalnızca test APK'ları içindir; sabit olduğu için
    yeni APK eskisinin üzerine kurulur. Play Store'a çıkarken yeni bir anahtar üretilip GitHub secret olarak saklanmalı.
26. **Sunucu adresi:** Web sürümü kendisini sunan sunucuya bağlanır. APK derlemede verilen adrese (varsayılan
    `https://koro-yol-oyunu.onrender.com`) bağlanır; adres uygulamanın ayarlarından değiştirilebilir.
27. **Barındırma:** Render ücretsiz web servisi (Docker). Bilgisayarsız kurulabildiği ve WebSocket desteklediği için seçildi.
    Tek örnek çalışmalı; uyuma süresi yolculuk öncesi bir kez açılarak aşılır. İnternetsiz otobüs için telefonun kendisinin
    sunucu olduğu bir mod ileride düşünülebilir.

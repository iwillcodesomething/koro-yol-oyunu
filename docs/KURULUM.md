# Kurulum ve çalıştırma

## Gerekenler

- Node.js 22 veya üstü
- pnpm 10 (`corepack enable` yeterli; sürüm `package.json` içindeki `packageManager` alanından gelir)

## Otobüste, internetsiz: oda sahibinin telefonu sunucu olur (önerilen)

Hesap, internet ya da bilgisayar gerekmez. Oyun sunucusu oda açan telefonun içinde çalışır.

1. **APK'yı indir (bir kez, internet varken):** GitHub'a giriş yapmış tarayıcıda
   https://github.com/iwillcodesomething/koro-yol-oyunu/releases/latest/download/yol-hikayesi.apk adresini aç.
   İnen dosyayı açınca Android "bilinmeyen kaynak" izni ister; tarayıcıya bir kez izin ver.
   Yalnızca oda açacak telefona kurmak yeterli.
2. **Hotspot'u aç:** Oda açacak telefonda Ayarlar → Kişisel erişim noktası (hotspot). Mobil veri kapalı olabilir;
   oyun internet kullanmaz. Herkes aynı Wi-Fi'a bağlıysa (ör. otobüs Wi-Fi'ı) hotspot da gerekmez.
3. **Oda aç:** Uygulamada adını yaz → "📡 Bu telefonda oda aç". Lobide bir QR kod ve adres (ör. `192.168.43.1:8080`) çıkar.
4. **Arkadaşlar:** Telefonlarını o hotspot'a bağlayıp kameralarıyla QR kodu okutur; tarayıcıda oyun açılır, oda kodu
   hazır gelir, adlarını yazıp "Katıl"a basarlar. Uygulama gerekmez. APK'sı olan biri "Başka telefondaki odaya katıl"
   bölümüne adresi ve kodu da yazabilir.

Oyun boyunca oda sahibinin telefonunda uygulama açık ve ekranda kalmalı (uygulama ekranı kendisi açık tutar);
uygulama kapanırsa oda kapanır. Hotspot'u oda açmadan önce açmak en sağlamı; sonradan açılırsa adres birkaç saniye içinde lobiye gelir.
Her yeni APK (GitHub Actions'taki "Android APK" işi) bir öncekinin üzerine kurulur, kaldırmaya gerek yoktur.

## İsteğe bağlı: internet sunucusu (Render)

Telefon modu yetiyorsa bu bölüm gerekmez. Herkesin kendi internetinden katılacağı bir sunucu istenirse:
render.com'da GitHub hesabıyla kaydolup "New" → "Web Service" → bu repo → Branch: `claude/v1` (birleştirildikten sonra `main`),
Language: Docker, Instance Type: Free → "Deploy" (ya da "Blueprint" ile `render.yaml`). Sonra APK'da ⚙️ →
"İnternet sunucusu" alanına adresi yaz. Ücretsiz plan 15 dakika boşta kalınca uyur; ilk açılış bir dakika sürebilir.

## Bilgisayarda geliştirme

```bash
pnpm install
pnpm dev
```

- Telefon arayüzü: http://localhost:5173 (Vite, değişiklikleri anında yansıtır)
- Sunucu: http://localhost:3000 (Vite `/socket.io` isteklerini buraya yönlendirir)

Aynı Wi-Fi'deki telefonlardan denemek için Vite'ın yazdığı ağ adresini (ör. `http://192.168.1.20:5173`) telefonda açın.
Tek kişiyle denemek için lobide "Bot ekle" ile odayı 4 kişiye tamamlayın.

## Tek süreçle çalıştırma (üretim gibi)

```bash
pnpm build
pnpm start          # http://localhost:3000
```

Sunucu derlenmiş istemciyi de sunar; ayrı bir web sunucusu gerekmez.

## Android APK'yı elle derlemek

Android Studio (veya Android SDK + Java 21) gerekir:

```bash
pnpm --filter @yol/istemci build:android
cd apps/istemci/android && ./gradlew assembleDebug
```

Derlemede `VITE_SUNUCU_ADRESI` verilirse APK'da internet sunucusu seçeneği de açılır (varsayılan boş: yalnızca telefon modu).
GitHub'da depo değişkeni `SUNUCU_ADRESI` tanımlanırsa Actions onu kullanır. Yerel sunucunun Java birim testleri:
`./gradlew testDebugUnitTest`.

## Ortam değişkenleri

| Değişken | Varsayılan | Ne işe yarar |
| --- | --- | --- |
| `PORT` | 3000 | Dinlenen port |
| `SECIM_SURESI_MS` | 30000 | Kart seçme süresi |
| `TANISMA_SURESI_MS` | 45000 | Karakter kartını okuma süresi |
| `BOT_GECIKME_MS` | 1500 | Botların seçim yapmadan önce bekleme süresi (üst sınır) |
| `ICERIK_DIZINI` | otomatik | `content/` başka yerdeyse yolu |
| `ISTEMCI_DIZINI` | otomatik | Derlenmiş istemci başka yerdeyse yolu |

## Docker

```bash
docker build -t koro-yol-oyunu .
docker run -p 3000:3000 koro-yol-oyunu
```

## Ücretsiz yayına alma

Oyun tek bir Node süreci ve WebSocket kullanır; veritabanı yoktur. Odalar bellekte tutulduğu için tek örnek (instance) çalıştırın.

- **Render:** "New Web Service" → bu repo → Runtime: Docker. Ücretsiz planda 15 dakika boşta kalınca uyur;
  yolculuktan önce adresi bir kez açıp uyandırın (ilk açılış yarım dakika sürebilir).
- **Fly.io:** `fly launch` (Dockerfile'ı bulur), `fly deploy`. `internal_port = 3000` olmalı ve makine sayısı 1'de kalmalı.

Otobüste internet zayıfsa: oyun ilk açılışta ~90 KB (gzip) indirir, sonra yalnızca küçük WebSocket mesajları gider.

## Kontroller

```bash
pnpm lint
pnpm typecheck
pnpm icerik:dogrula --rapor   # içerik şeması + 200 simülasyon
pnpm test                      # motor ve sunucu testleri
pnpm bot                       # 6 telefon + 2 botla uçtan uca tam oyun
pnpm bot:yerel                 # aynısı, telefondaki yerel sunucu protokolüyle
pnpm tarayici                  # gerçek Chrome QR bağlantısıyla odaya katılıp oyunu bitirir (önce pnpm build)
pnpm boyut                     # istemci paketi < 1 MB
```

GitHub Actions aynı adımları her PR'da çalıştırır (`.github/workflows/ci.yml`).

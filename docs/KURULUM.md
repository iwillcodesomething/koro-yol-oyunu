# Kurulum ve çalıştırma

## Gerekenler

- Node.js 22 veya üstü
- pnpm 10 (`corepack enable` yeterli; sürüm `package.json` içindeki `packageManager` alanından gelir)

## Bilgisayar olmadan, yalnızca telefonla

1. **Sunucuyu Render'da aç (bir kez):** Telefonun tarayıcısında render.com'a girip GitHub hesabıyla kaydol.
   "New" → "Web Service" → GitHub'ı bağla ve yalnızca `koro-yol-oyunu` reposuna izin ver → repoyu seç.
   Branch: `claude/v1` (birleştirildikten sonra `main`), Language: Docker, Instance Type: **Free**,
   Name: `koro-yol-oyunu` → "Deploy". İlk derleme birkaç dakika sürer. Adres `https://koro-yol-oyunu.onrender.com` olur
   (ad alınmışsa Render sonuna ek koyar). İstersen "New" → "Blueprint" ile repodaki `render.yaml` da kullanılabilir.
2. **APK'yı indir:** GitHub'a giriş yapmış tarayıcıda
   https://github.com/iwillcodesomething/koro-yol-oyunu/releases/latest/download/yol-hikayesi.apk adresini aç.
   İnen dosyayı açınca Android "bilinmeyen kaynak" izni ister; tarayıcıya bir kez izin ver.
3. **Bağlan:** Uygulama varsayılan olarak `https://koro-yol-oyunu.onrender.com` adresine bağlanır.
   Render farklı bir adres verdiyse ⚙️ → "Sunucu adresi" alanına yazıp kaydet.
4. **Arkadaşlar:** APK'yı paylaşmak zorunda değilsin. Sunucu adresi tarayıcıda açılınca oyun orada da çalışır;
   lobideki "Bağlantıyı paylaş" düğmesi bu adresi oda koduyla birlikte gönderir.

Render'ın ücretsiz planı 15 dakika boşta kalınca uyur; uyanması bir dakika kadar sürer. Yolculuktan önce adresi bir kez açın.
Her yeni APK (GitHub Actions'taki "Android APK" işi) bir öncekinin üzerine kurulur, kaldırmaya gerek yoktur.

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

Derlemede `VITE_SUNUCU_ADRESI` verilirse APK o adrese bağlanır. GitHub'da depo değişkeni `SUNUCU_ADRESI`
tanımlanırsa Actions onu kullanır.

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
pnpm boyut                     # istemci paketi < 1 MB
```

GitHub Actions aynı adımları her PR'da çalıştırır (`.github/workflows/ci.yml`).

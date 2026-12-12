/**
 * Tarayıcıyla uçtan uca deneme: "oda sahibinin telefonu" burada Node'da taklit edilir
 * (istemci dosyalarını sunar + /ws), gerçek bir Chrome sayfası QR bağlantısını açar,
 * odaya katılır, sayfayı yeniler ve oyunu sonuna kadar izler.
 *
 *   pnpm --filter @yol/istemci build && pnpm tarayici
 *   CHROME_YOLU=/yol/chrome pnpm tarayici
 *
 * Chrome yoksa (ör. internetsiz geliştirme makinesi) uyarı verip atlar; CI'da her zaman çalışır.
 */
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { icerikYukle } from "@yol/motor/node";
import { chromium } from "playwright-core";
import { OtomatikOyuncu } from "../apps/sunucu/test/otomatik-oyuncu";
import { yerelSunucuBaslat } from "../apps/sunucu/test/yerel-sunucu";

function hata(mesaj: string): never {
  console.error(`✗ ${mesaj}`);
  process.exit(1);
}

function chromeBul(): string | undefined {
  if (process.env.CHROME_YOLU) return process.env.CHROME_YOLU;
  for (const ad of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) {
    try {
      const yol = execSync(`command -v ${ad}`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
      if (yol) return yol;
    } catch {
      // yok
    }
  }
  return undefined;
}

const dist = join(process.cwd(), "apps/istemci/dist");
if (!existsSync(join(dist, "index.html"))) hata("Önce istemciyi derle: pnpm --filter @yol/istemci build");
const chrome = chromeBul();
if (!chrome) {
  console.warn("⚠ Chrome bulunamadı, tarayıcı denemesi atlandı (CHROME_YOLU ile verilebilir).");
  process.exit(process.env.CI ? 1 : 0);
}

const sunucu = await yerelSunucuBaslat(icerikYukle(), { tanismaMs: 3_000, secimMs: 3_000, botGecikmeMs: 50 }, { statikDizin: dist });
const host = new OtomatikOyuncu("", "Oda Sahibi", { ozelTasima: sunucu.bellekTasima(), devamGecikmeMs: 300 });
await host.baglan();
const kod = await host.olustur();
const arkadaslar = ["Ali", "Veli"].map((ad) => new OtomatikOyuncu(sunucu.url, ad, { tasima: "yerel" }));
for (const a of arkadaslar) {
  await a.baglan();
  const y = await a.katil(kod);
  if (!y.tamam) hata(`${a.ad} katılamadı: ${y.hata}`);
}

const tarayici = await chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] });
const sayfa = await tarayici.newPage({ viewport: { width: 390, height: 844 } });
const sayfaHatalari: string[] = [];
sayfa.on("pageerror", (e) => sayfaHatalari.push(String(e)));
sayfa.on("console", (m) => {
  if (m.type() === "error") sayfaHatalari.push(m.text());
});

try {
  await sayfa.goto(`${sunucu.url}/?oda=${kod}`);
  if (await sayfa.getByText("Bu telefonda oda aç").count()) hata("Telefondan açılan sayfa uygulama gibi davranıyor");
  await sayfa.getByPlaceholder("Örn. Ayşe").fill("Tülay");
  await sayfa.getByRole("button", { name: "Katıl" }).click();
  await sayfa.getByText("Tülay (sen)").waitFor({ timeout: 5_000 });
  console.log(`✓ Tarayıcı QR bağlantısıyla odaya katıldı (${host.son?.oyuncular.length} oyuncu).`);

  await sayfa.reload();
  await sayfa.getByText("Tülay (sen)").waitFor({ timeout: 5_000 });
  console.log("✓ Sayfa yenilenince aynı odaya geri döndü.");

  const y = await host.istek("oyun:baslat");
  if (!y.tamam) hata(`Oyun başlamadı: ${y.hata}`);
  await sayfa.getByText("Yol arkadaşların").waitFor({ timeout: 10_000 });
  console.log("✓ Oyun başladı, tarayıcı karakterini gördü.");
  await host.bekle((g) => g.faz === "bitti", 120_000);
  await sayfa.getByText("Hikâyeyi paylaş").waitFor({ timeout: 10_000 }).catch(async () => {
    await sayfa.screenshot({ path: "tarayici-hata.png" });
    hata("Tarayıcıda sonuç ekranı görünmedi (tarayici-hata.png)");
  });
  console.log(`✓ Oyun bitti, tarayıcı sonuç ekranında (${host.bolumler.size} hikâye bölümü).`);
  if (sayfaHatalari.length) hata(`Sayfa hataları: ${sayfaHatalari.join(" | ")}`);
} finally {
  await tarayici.close();
  for (const o of [host, ...arkadaslar]) o.kapat();
  await sunucu.kapat();
}
process.exit(0);

/**
 * Tarayıcıyla uçtan uca deneme: "oda sahibinin telefonu" burada Node'da taklit edilir
 * (istemci dosyalarını sunar + /ws), gerçek bir Chrome sayfası QR bağlantısını açar,
 * odaya katılır, sayfayı yeniler ve bir oyunu baştan sona gerçekten oynar (cevap yazar, oy verir).
 * Her ekranın görüntüsü ekran-goruntuleri/ klasörüne kaydedilir (CI bunları yükler).
 *
 *   pnpm --filter @yol/istemci build && pnpm tarayici
 *   CHROME_YOLU=/yol/chrome pnpm tarayici
 *
 * Chrome yoksa (ör. internetsiz geliştirme makinesi) uyarı verip atlar; CI'da her zaman çalışır.
 */
import { execSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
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

const CIKTI = join(process.cwd(), "ekran-goruntuleri");
mkdirSync(CIKTI, { recursive: true });

const sunucu = await yerelSunucuBaslat(
  icerikYukle(),
  { kadroMs: 2_500, yazMs: 8_000, oylaMs: 6_000, sonucMs: 3_000, botGecikmeMs: 50 },
  { statikDizin: dist },
);
const host = new OtomatikOyuncu("", "Oda Sahibi", { ozelTasima: sunucu.bellekTasima(), gecikmeMs: 300 });
await host.baglan();
const kod = await host.olustur();
host.gonder("oda:ayar", { turSayisi: 4 });
const arkadaslar = ["Ali", "Veli"].map((ad) => new OtomatikOyuncu(sunucu.url, ad, { tasima: "yerel", gecikmeMs: 300 }));
for (const a of arkadaslar) {
  await a.baglan();
  const y = await a.katil(kod);
  if (!y.tamam) hata(`${a.ad} katılamadı: ${y.hata}`);
}

const tarayici = await chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] });
const sayfa = await tarayici.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const sayfaHatalari: string[] = [];
sayfa.on("pageerror", (e) => sayfaHatalari.push(String(e)));
sayfa.on("console", (m) => {
  if (m.type() === "error") sayfaHatalari.push(m.text());
});

let sira = 0;
const TUR_DOSYA: Record<string, string> = { "Boşluğu doldur": "doldur", "Kim yapar?": "kimyapar", "Kim yazdı?": "kimyazdi" };
const goruntu = async (ad: string) => {
  ad = ad.replace(/Boşluğu doldur|Kim yapar\?|Kim yazdı\?/g, (t) => TUR_DOSYA[t] ?? t).replace(/[^a-z0-9-]/gi, "_");
  sira += 1;
  const dosya = `${String(sira).padStart(2, "0")}-${ad}`;
  await sayfa.screenshot({ path: join(CIKTI, `${dosya}.png`), fullPage: true });
  // İsteğe bağlı: küçük JPEG'i günlüğe yaz (artifact indirilemeyen ortamlarda gözden geçirmek için).
  if (process.env.EKRAN_GUNLUK) {
    const jpeg = await sayfa.screenshot({ type: "jpeg", quality: 55, scale: "css", fullPage: true });
    console.log(`EKRAN ${dosya} ${jpeg.toString("base64")}`);
  }
};

const CEVAPLAR = ["Muavinin gizli playlisti", "Şoförün annesi", "Kayıp mola tostu", "Alto partisi", "Gece 3 korosu"];

try {
  await sayfa.goto(`${sunucu.url}/?oda=${kod}`);
  if (await sayfa.getByText("Bu telefonda oda aç").count()) hata("Telefondan açılan sayfa uygulama gibi davranıyor");
  await sayfa.waitForTimeout(800);
  await goruntu("giris");
  await sayfa.getByPlaceholder("Adın ya da lakabın").fill("Tülay");
  await sayfa.getByRole("button", { name: "Otobüse bin" }).click();
  await sayfa.locator(".oyuncu.ben", { hasText: "Tülay" }).waitFor({ timeout: 5_000 });
  console.log(`✓ Tarayıcı QR bağlantısıyla odaya katıldı (${host.son?.oyuncular.length} oyuncu).`);

  await sayfa.reload();
  await sayfa.locator(".oyuncu.ben", { hasText: "Tülay" }).waitFor({ timeout: 5_000 });
  console.log("✓ Sayfa yenilenince aynı odaya geri döndü.");
  await sayfa.waitForTimeout(800);
  await goruntu("lobi");

  const y = await host.istek("oyun:baslat");
  if (!y.tamam) hata(`Oyun başlamadı: ${y.hata}`);
  await sayfa.locator(".kadro .unvan").waitFor({ timeout: 10_000 });
  await sayfa.waitForTimeout(900);
  await goruntu("kadro");
  console.log("✓ Oyun başladı, tarayıcı unvanını gördü.");

  // Oyunu tarayıcıdaki oyuncu olarak oyna: her fazda ne yapılacaksa yap.
  const yapilan = new Set<string>();
  const turler = new Set<string>();
  let cevapSayisi = 0;
  let oySayisi = 0;
  const bitis = Date.now() + 150_000;
  for (;;) {
    if (Date.now() > bitis) hata("Oyun zamanında bitmedi");
    const faz = ((await sayfa.locator(".uygulama").getAttribute("class")) ?? "").match(/faz-(\w+)/)?.[1];
    const durak = (await sayfa.locator(".tabela-alt").textContent().catch(() => "")) ?? "";
    const tur = (await sayfa.locator(".tur-adi").first().textContent().catch(() => "")) ?? "";
    const anahtar = `${faz}|${durak}`;
    if (faz === "final") break;
    if (yapilan.has(anahtar) || !faz || faz === "kadro") {
      await sayfa.waitForTimeout(200);
      continue;
    }
    if (faz === "yaz") {
      const girdi = sayfa.locator(".cevap-formu textarea");
      if (await girdi.count()) {
        await girdi.fill(CEVAPLAR[cevapSayisi % CEVAPLAR.length]!);
        if (!turler.has(`yaz:${tur}`)) await goruntu(`yaz-${tur}`);
        await sayfa.getByRole("button", { name: "Gönder" }).click();
        // Son cevap gelince oylama hemen başlar, "Gönderildi" görünmeyebilir: kutunun kaybolması yeter.
        await girdi.waitFor({ state: "detached", timeout: 3_000 });
        cevapSayisi += 1;
        turler.add(`yaz:${tur}`);
        yapilan.add(anahtar);
      }
    } else if (faz === "oyla") {
      await sayfa.waitForTimeout(700);
      // Oylama ekranının görüntüsü oy vermeden önce: son oy gelince sonuç hemen açılır.
      if (!turler.has(`oyla:${tur}`)) await goruntu(`oyla-${tur}`);
      turler.add(`oyla:${tur}`);
      const secenek = sayfa.locator(".cevap-bileti, .kisi-dugme").first();
      if (await secenek.count()) {
        await secenek.click();
        oySayisi += 1;
      }
      yapilan.add(anahtar);
    } else if (faz === "sonuc") {
      await sayfa.waitForTimeout(2_600);
      if (!turler.has(`sonuc:${tur}`)) await goruntu(`sonuc-${tur}`);
      turler.add(`sonuc:${tur}`);
      yapilan.add(anahtar);
    } else {
      await sayfa.waitForTimeout(200);
    }
  }
  if (cevapSayisi === 0 || oySayisi === 0) hata(`Tarayıcı oynayamadı (cevap ${cevapSayisi}, oy ${oySayisi})`);
  console.log(`✓ Tarayıcı oynadı: ${cevapSayisi} cevap, ${oySayisi} oy.`);

  const hepsi = sayfa.getByRole("button", { name: "Hepsini göster" });
  await sayfa.waitForTimeout(2_500);
  await goruntu("final-defter");
  if (await hepsi.count()) await hepsi.click();
  await sayfa.getByRole("button", { name: "Yol defterini paylaş" }).waitFor({ timeout: 10_000 }).catch(async () => {
    await goruntu("hata");
    hata("Tarayıcıda final ekranı görünmedi");
  });
  await sayfa.waitForTimeout(1_800);
  await goruntu("final");
  const destan = await sayfa.locator(".destan-cumlesi").allTextContents();
  if (destan.length < 3 || destan.some((d) => /\{|\}|___/.test(d))) hata(`Destan bozuk: ${destan.join(" / ")}`);
  console.log(`✓ Final ekranı: ${destan.length} satırlık yol defteri, ${await sayfa.locator(".odul").count()} ödül.`);
  if (sayfaHatalari.length) hata(`Sayfa hataları: ${sayfaHatalari.join(" | ")}`);
} finally {
  await tarayici.close();
  for (const o of [host, ...arkadaslar]) o.kapat();
  await sunucu.kapat();
}
process.exit(0);

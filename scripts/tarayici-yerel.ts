/**
 * Tarayıcıyla uçtan uca deneme: "oda sahibinin telefonu" burada Node'da taklit edilir
 * (istemci dosyalarını sunar + /ws), gerçek bir Chrome sayfası QR bağlantısını açar,
 * odaya katılır, sayfayı yeniler, önce bir Hain Kim sonra bir Şarkı Savaşı oyununu baştan sona
 * gerçekten oynar (kartına bakar, oy verir, şarkı söyledik der, hakemlik yapar, mırıldanır).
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
  {
    anonsMs: 1_600,
    kartMs: 9_000,
    ipucuMs: 9_000,
    oyMs: 9_000,
    tahminMs: 6_000,
    acilisMs: 4_500,
    siraMs: 7_000,
    hakemMs: 5_000,
    mirildanMs: 9_000,
    sarkiAcilisMs: 3_500,
    botGecikmeMs: 250,
  },
  { statikDizin: dist },
);
const host = new OtomatikOyuncu("", "Oda Sahibi", { ozelTasima: sunucu.bellekTasima(), gecikmeMs: 300 });
await host.baglan();
const kod = await host.olustur();
host.gonder("oda:ayar", { mod: "hain", elSayisi: 3 });
const arkadaslar = ["Ali", "Veli"].map((ad) => new OtomatikOyuncu(sunucu.url, ad, { tasima: "yerel", gecikmeMs: 300 }));
for (const a of arkadaslar) {
  await a.baglan();
  const y = await a.katil(kod);
  if (!y.tamam) hata(`${a.ad} katılamadı: ${y.hata}`);
}
host.gonder("oda:botEkle");

const tarayici = await chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] });
const sayfa = await tarayici.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const sayfaHatalari: string[] = [];
sayfa.on("pageerror", (e) => sayfaHatalari.push(String(e)));
sayfa.on("console", (m) => {
  if (m.type() === "error") sayfaHatalari.push(m.text());
});

let sira = 0;
const goruntu = async (ad: string) => {
  ad = ad.replace(/[^a-z0-9-]/gi, "_");
  sira += 1;
  const dosya = `${String(sira).padStart(2, "0")}-${ad}`;
  await sayfa.screenshot({ path: join(CIKTI, `${dosya}.png`), fullPage: true });
  // İsteğe bağlı: küçük JPEG'i günlüğe yaz (artifact indirilemeyen ortamlarda gözden geçirmek için).
  if (process.env.EKRAN_GUNLUK) {
    const jpeg = await sayfa.screenshot({ type: "jpeg", quality: 55, scale: "css", fullPage: true });
    console.log(`EKRAN ${dosya} ${jpeg.toString("base64")}`);
  }
};

async function durum() {
  const sinif = (await sayfa.locator(".uygulama").getAttribute("class")) ?? "";
  const faz = sinif.match(/faz-(\w+)/)?.[1] ?? "";
  const ust = ((await sayfa.locator(".ust-yazi").textContent().catch(() => "")) ?? "").trim();
  return { faz, ust };
}

const gorulen = new Set<string>();
async function birKezGoruntu(anahtar: string, ad: string, bekleMs = 700) {
  if (gorulen.has(anahtar)) return;
  gorulen.add(anahtar);
  await sayfa.waitForTimeout(bekleMs);
  await goruntu(ad);
}

/** Tarayıcıdaki oyuncu olarak bir oyunu sonuna kadar oynar; yaptıklarını sayar. */
async function oyna(oyun: string) {
  const sayac = { kart: 0, hazir: 0, oy: 0, tahmin: 0, soyledik: 0, hakem: 0, bildi: 0 };
  const yapilan = new Set<string>();
  const bitis = Date.now() + 240_000;
  for (;;) {
    if (Date.now() > bitis) {
      await goruntu(`${oyun}-takildi`);
      hata(`${oyun} zamanında bitmedi`);
    }
    const { faz, ust } = await durum();
    if (faz === "final") break;
    const anahtar = `${faz}|${ust}`;
    const tik = (ad: string) => sayfa.getByRole("button", { name: ad, exact: true });
    if (faz === "anons") {
      await birKezGoruntu(`${oyun}-anons-${ust}`, `${oyun}-anons`, 500);
    } else if (faz === "kart" && !yapilan.has(anahtar)) {
      await birKezGoruntu(`${oyun}-kart`, `${oyun}-kart-kapali`, 400);
      const kart = sayfa.locator(".gizli-kart");
      const kutu = await kart.boundingBox();
      if (kutu) {
        await sayfa.mouse.move(kutu.x + kutu.width / 2, kutu.y + kutu.height / 2);
        await sayfa.mouse.down();
        await sayfa.waitForTimeout(400);
        if (!gorulen.has(`${oyun}-kart-acik`)) {
          gorulen.add(`${oyun}-kart-acik`);
          await goruntu(`${oyun}-kart-acik`);
        }
        await sayfa.mouse.up();
        sayac.kart += 1;
      }
      await tik("Gördüm").click();
      sayac.hazir += 1;
      yapilan.add(anahtar);
    } else if (faz === "ipucu" && !yapilan.has(anahtar)) {
      await birKezGoruntu(`${oyun}-ipucu`, `${oyun}-ipucu`, 500);
      await tik("Oylamaya hazırım").click();
      sayac.hazir += 1;
      yapilan.add(anahtar);
    } else if (faz === "oy" && !yapilan.has(anahtar)) {
      await birKezGoruntu(`${oyun}-oy`, `${oyun}-oy`, 500);
      await sayfa.locator(".aday").first().click();
      sayac.oy += 1;
      yapilan.add(anahtar);
      await sayfa.waitForTimeout(300);
      await birKezGoruntu(`${oyun}-oy-verildi`, `${oyun}-oy-verildi`, 100);
    } else if (faz === "tahmin" && !yapilan.has(anahtar)) {
      await birKezGoruntu(`${oyun}-tahmin-${await sayfa.locator(".hain-tahmin").count()}`, `${oyun}-tahmin`, 400);
      const secenek = sayfa.locator(".secenek").first();
      if (await secenek.count()) {
        await secenek.click();
        sayac.tahmin += 1;
      }
      yapilan.add(anahtar);
    } else if (faz === "acilis") {
      await birKezGoruntu(`${oyun}-acilis-${ust}`, `${oyun}-acilis`, 2_400);
    } else if (faz === "sira") {
      const dugme = tik("Söyledik");
      if (await dugme.count()) {
        await birKezGoruntu(`${oyun}-sira-sizde`, `${oyun}-sira-sizde`, 400);
        await dugme.click().catch(() => {});
        sayac.soyledik += 1;
        await sayfa.waitForTimeout(400);
      } else {
        await birKezGoruntu(`${oyun}-sira-bekle`, `${oyun}-sira-bekle`, 400);
      }
    } else if (faz === "hakem") {
      const dugme = sayfa.locator(".hakem-dugme.evet:not(:disabled)");
      if (await dugme.count()) {
        await birKezGoruntu(`${oyun}-hakem`, `${oyun}-hakem`, 300);
        await dugme.click().catch(() => {});
        sayac.hakem += 1;
      } else {
        await birKezGoruntu(`${oyun}-hakem-bekle`, `${oyun}-hakem-bekle`, 300);
      }
    } else if (faz === "mirildan") {
      const dugme = tik("Bildiler");
      if (await dugme.count()) {
        await birKezGoruntu(`${oyun}-mirildan-ben`, `${oyun}-mirildan-ben`, 400);
        if (sayac.bildi < 2) {
          await sayfa.waitForTimeout(900);
          await dugme.click().catch(() => {});
          sayac.bildi += 1;
          if (sayac.bildi === 1) await birKezGoruntu(`${oyun}-mirildan-bildi`, `${oyun}-mirildan-bildi`, 250);
        }
      } else {
        await birKezGoruntu(`${oyun}-mirildan-dinle`, `${oyun}-mirildan-dinle`, 400);
      }
    }
    await sayfa.waitForTimeout(150);
  }
  await sayfa.waitForTimeout(2_200);
  await goruntu(`${oyun}-final`);
  return sayac;
}

try {
  await sayfa.goto(`${sunucu.url}/?oda=${kod}`);
  if (await sayfa.getByText("Bu telefonda oda aç").count()) hata("Telefondan açılan sayfa uygulama gibi davranıyor");
  await sayfa.waitForTimeout(800);
  await goruntu("giris");
  await sayfa.getByPlaceholder("Adın ya da lakabın").fill("Tülay");
  await sayfa.getByRole("button", { name: "Katıl" }).click();
  await sayfa.locator(".oyuncu.ben", { hasText: "Tülay" }).waitFor({ timeout: 5_000 });
  console.log(`✓ Tarayıcı QR bağlantısıyla odaya katıldı (${host.son?.oyuncular.length} oyuncu).`);

  await sayfa.reload();
  await sayfa.locator(".oyuncu.ben", { hasText: "Tülay" }).waitFor({ timeout: 5_000 });
  console.log("✓ Sayfa yenilenince aynı odaya geri döndü.");
  await sayfa.getByLabel("Grubun kelimesi").fill("Muavin Ahmet");
  await sayfa.getByRole("button", { name: "Ekle" }).click();
  await sayfa.locator(".cip", { hasText: "Muavin Ahmet" }).waitFor({ timeout: 3_000 });
  await sayfa.waitForTimeout(600);
  await goruntu("lobi-hain");

  let y = await host.istek("oyun:baslat");
  if (!y.tamam) hata(`Hain Kim başlamadı: ${y.hata}`);
  const hain = await oyna("hain");
  if (sayac0(hain.kart) || sayac0(hain.oy)) hata(`Tarayıcı Hain Kim oynayamadı: ${JSON.stringify(hain)}`);
  const podyum = await sayfa.locator(".basamak:not(.bos)").count();
  if (podyum !== 3) hata(`Final podyumunda ${podyum} kişi var`);
  console.log(`✓ Hain Kim oynandı: ${JSON.stringify(hain)}, ${await sayfa.locator(".odul").count()} ödül.`);

  // Şarkı Savaşı: iki takım, botlarla.
  host.gonder("oyun:lobiyeDon");
  await sayfa.locator(".faz-lobi").waitFor({ timeout: 5_000 });
  host.gonder("oda:ayar", { mod: "sarki", grupSayisi: 2, elSayisi: 3 });
  host.gonder("oda:botEkle");
  host.gonder("oda:botEkle");
  host.gonder("oda:karistir");
  await sayfa.locator(".mod-karti.sarki.secili").waitFor({ timeout: 5_000 });
  await sayfa.waitForTimeout(700);
  await goruntu("lobi-sarki");
  y = await host.istek("oyun:baslat");
  if (!y.tamam) hata(`Şarkı Savaşı başlamadı: ${y.hata}`);
  const sarki = await oyna("sarki");
  const takimlar = await sayfa.locator(".takim-sirasi li").count();
  if (takimlar !== 2) hata(`Finalde ${takimlar} takım var`);
  console.log(`✓ Şarkı Savaşı oynandı: ${JSON.stringify(sarki)}.`);
  if (sayfaHatalari.length) hata(`Sayfa hataları: ${sayfaHatalari.join(" | ")}`);
} finally {
  await tarayici.close();
  for (const o of [host, ...arkadaslar]) o.kapat();
  await sunucu.kapat();
}

function sayac0(n: number) {
  return n === 0;
}
process.exit(0);

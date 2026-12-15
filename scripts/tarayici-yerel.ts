/// <reference lib="dom" />
/**
 * Tarayıcıyla uçtan uca deneme: "oda sahibinin telefonu" burada Node'da taklit edilir
 * (istemci dosyalarını sunar + /ws), gerçek bir Chrome sayfası QR bağlantısını açar,
 * odaya katılır, sayfayı yeniler, önce altı kişilik bir Yol Hikâyesi sonra bir Şarkı Savaşı oyununu baştan sona
 * gerçekten oynar (tanışma cevabı yazar, kaptanken seçer ya da sıralar, tahmin eder, oy verir, yıldızken hamle seçer,
 * finalde hikâyeyi sayfa sayfa okur; şarkı söyledik der, hakemlik yapar, mırıldanır).
 * Her ekranın görüntüsü iki boyda (390×844 ve küçük telefon 360×640) ekran-goruntuleri/ klasörüne kaydedilir.
 * Her görüntüde ekranın taşmadığı da denetlenir: hiçbir parça ekranın dışına ya da altına kaymamalı.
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
    tanismaMs: 12_000,
    soruMs: 14_000,
    acilisMs: 12_000,
    hamleSonMs: 3_500,
    anonsMs: 2_200,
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
host.gonder("oda:ayar", { mod: "hikaye", elSayisi: 5 });
const arkadaslar = ["Ali", "Veli"].map((ad) => new OtomatikOyuncu(sunucu.url, ad, { tasima: "yerel", gecikmeMs: 300 }));
for (const a of arkadaslar) {
  await a.baglan();
  const y = await a.katil(kod);
  if (!y.tamam) hata(`${a.ad} katılamadı: ${y.hata}`);
}
host.gonder("oda:botEkle");
host.gonder("oda:botEkle");

const tarayici = await chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] });
const sayfa = await tarayici.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const sayfaHatalari: string[] = [];
sayfa.on("pageerror", (e) => sayfaHatalari.push(String(e)));
sayfa.on("console", (m) => {
  if (m.type() === "error") sayfaHatalari.push(m.text());
});

let sira = 0;
const tasmalar: string[] = [];
/** Ekranın içindeki her görünür parça .ekran kutusunun içinde mi? Kaydırma çubuğu da yok mu? */
async function tasmaDenetle(ad: string) {
  const sorun = await sayfa.evaluate(() => {
    const kok = document.scrollingElement!;
    const sorunlar: string[] = [];
    if (kok.scrollHeight > innerHeight + 1) sorunlar.push(`sayfa ${kok.scrollHeight}px, ekran ${innerHeight}px`);
    const e = document.querySelector(".ekran");
    if (!e) return sorunlar;
    const r = e.getBoundingClientRect();
    for (const x of e.querySelectorAll<HTMLElement>("*")) {
      const k = x.getBoundingClientRect();
      if (!k.width || !k.height || getComputedStyle(x).visibility === "hidden") continue;
      if (x.closest("svg") && x.tagName !== "svg") continue;
      if (k.bottom > r.bottom + 1 || k.right > r.right + 1) {
        sorunlar.push(`${x.tagName.toLowerCase()}.${String(x.className).trim().replace(/\s+/g, ".")} ${Math.round(k.bottom - r.bottom)}px`);
        if (sorunlar.length > 4) break;
      }
    }
    return sorunlar;
  });
  if (sorun.length) tasmalar.push(`${ad}: ${sorun.join(", ")}`);
}

const goruntu = async (ad: string) => {
  ad = ad.replace(/[^a-z0-9-]/gi, "_");
  sira += 1;
  const dosya = `${String(sira).padStart(2, "0")}-${ad}`;
  for (const [boy, en, yukseklik] of [
    ["", 390, 844],
    ["-kucuk", 360, 640],
  ] as const) {
    await sayfa.setViewportSize({ width: en, height: yukseklik });
    await sayfa.waitForTimeout(120);
    await tasmaDenetle(`${dosya}${boy}`);
    await sayfa.screenshot({ path: join(CIKTI, `${dosya}${boy}.png`) });
    // İsteğe bağlı: küçük JPEG'i günlüğe yaz (artifact indirilemeyen ortamlarda gözden geçirmek için).
    if (process.env.EKRAN_GUNLUK) {
      const jpeg = await sayfa.screenshot({ type: "jpeg", quality: 55, scale: "css" });
      console.log(`EKRAN ${dosya}${boy} ${jpeg.toString("base64")}`);
    }
  }
  await sayfa.setViewportSize({ width: 390, height: 844 });
};

async function durum() {
  const sinif = (await sayfa.locator(".uygulama").getAttribute("class")) ?? "";
  const faz = sinif.match(/faz-(\w+)/)?.[1] ?? "";
  const ust = ((await sayfa.locator(".ust-yazi").textContent().catch(() => "")) ?? "").trim();
  const durak = ((await sayfa.locator(".durak-no").first().textContent({ timeout: 300 }).catch(() => "")) ?? "").trim();
  return { faz, ust, durak };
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
  const sayac = { cevap: 0, secim: 0, siralama: 0, hamle: 0, soyledik: 0, hakem: 0, bildi: 0 };
  const yapilan = new Set<string>();
  const bitis = Date.now() + 300_000;
  for (;;) {
    if (Date.now() > bitis) {
      await goruntu(`${oyun}-takildi`);
      hata(`${oyun} zamanında bitmedi`);
    }
    const { faz, ust, durak } = await durum();
    if (faz === "final") break;
    const anahtar = `${faz}|${ust}|${durak}`;
    const tik = (ad: string) => sayfa.getByRole("button", { name: ad, exact: true });
    if (faz === "anons") {
      await birKezGoruntu(`${oyun}-anons-${ust}`, `${oyun}-anons`, 1_400);
    } else if (faz === "tanisma" && !yapilan.has(anahtar)) {
      await birKezGoruntu(`${oyun}-tanisma`, `${oyun}-tanisma`, 900);
      await sayfa.getByLabel("Cevabın").fill("kırmızı termos");
      await tik("Yaz").click();
      sayac.cevap += 1;
      yapilan.add(anahtar);
      await birKezGoruntu(`${oyun}-tanisma-yazdi`, `${oyun}-tanisma-yazdi`, 500);
    } else if (faz === "soru" && !yapilan.has(anahtar)) {
      const kisiler = sayfa.locator(".kisi:not(:disabled)");
      if (!(await kisiler.count())) {
        await birKezGoruntu(`${oyun}-izle`, `${oyun}-soru-izle`, 400);
        yapilan.add(anahtar);
        continue;
      }
      const sirala = await sayfa.getByRole("button", { name: /kişi daha seç|Sıralamayı gönder/ }).count();
      const etiket = ((await sayfa.locator(".soru-blok .etiket").textContent()) ?? "").trim();
      const tur = etiket.startsWith("Herkes") ? "oy" : etiket.startsWith("Kaptan sensin") ? "kaptan" : "tahmin";
      await birKezGoruntu(`${oyun}-soru-${sirala ? "sirala" : tur}`, `${oyun}-soru-${sirala ? "sirala" : tur}`, 600);
      if (sirala) {
        const n = Math.min(3, await kisiler.count());
        for (let i = 0; i < n; i++) await kisiler.nth(i).click();
        await birKezGoruntu(`${oyun}-sirala-secti`, `${oyun}-soru-sirala-secti`, 200);
        await tik("Sıralamayı gönder").click();
        sayac.siralama += 1;
      } else {
        await kisiler.nth(sayac.secim % (await kisiler.count())).click();
        sayac.secim += 1;
        await sayfa.locator(".kisi.secili").waitFor({ timeout: 3_000 }).catch(() => {});
        await birKezGoruntu(`${oyun}-secti-${tur}`, `${oyun}-soru-${tur}-secti`, 200);
      }
      yapilan.add(anahtar);
    } else if (faz === "acilis" && (await sayfa.locator(".ekran.acilis").count())) {
      const hamleDugmeleri = sayfa.locator(".hamle-dugmeler .dugme");
      if ((await hamleDugmeleri.count()) && !yapilan.has(`hamle${anahtar}`)) {
        yapilan.add(`hamle${anahtar}`);
        await birKezGoruntu(`${oyun}-yildiz`, `${oyun}-acilis-yildiz`, 800);
        await hamleDugmeleri.nth(sayac.hamle % 2).click();
        if (await sayfa.getByText("Kimi?").count()) {
          await birKezGoruntu(`${oyun}-kimi`, `${oyun}-acilis-kimi`, 300);
          await sayfa.locator(".kisi:not(:disabled)").first().click();
        }
        sayac.hamle += 1;
      } else if (await sayfa.locator(".hamle .hikaye-satiri").count()) {
        await birKezGoruntu(`${oyun}-hamle-${durak}`, `${oyun}-acilis-hamle`, 600);
      } else {
        await birKezGoruntu(`${oyun}-acilis-${durak}`, `${oyun}-acilis`, 700);
      }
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
  await sayfa.waitForTimeout(1_200);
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
  await sayfa.locator(".lobi-kisi.ben", { hasText: "Tülay" }).waitFor({ timeout: 5_000 });
  console.log(`✓ Tarayıcı QR bağlantısıyla odaya katıldı (${host.son?.oyuncular.length} oyuncu).`);

  await sayfa.reload();
  await sayfa.locator(".lobi-kisi.ben", { hasText: "Tülay" }).waitFor({ timeout: 5_000 });
  console.log("✓ Sayfa yenilenince aynı odaya geri döndü.");
  await sayfa.waitForTimeout(600);
  await goruntu("lobi-hikaye");

  let y = await host.istek("oyun:baslat");
  if (!y.tamam) hata(`Yol Hikâyesi başlamadı: ${y.hata}`);
  const hikaye = await oyna("hikaye");
  if (hikaye.cevap !== 1 || hikaye.secim + hikaye.siralama < 3) hata(`Tarayıcı Yol Hikâyesi oynayamadı: ${JSON.stringify(hikaye)}`);
  const noktalar = await sayfa.locator(".sayfa-noktalari span").count();
  if (noktalar !== 6) hata(`Finalde ${noktalar} sayfa var, 6 bekleniyordu (5 durak ve sonuç)`);
  for (let i = 1; i < noktalar; i++) {
    const satirlar = await sayfa.locator(".sayfa .hikaye-satiri").allTextContents();
    if (satirlar.length !== 3 || satirlar.some((x) => /[{}]/.test(x))) hata(`Final sayfası ${i}: ${JSON.stringify(satirlar)}`);
    if (i <= 2) await goruntu(`hikaye-final-sayfa-${i}`);
    await sayfa.getByRole("button", { name: /^(İleri|Sonuç)$/ }).click();
    await sayfa.waitForTimeout(250);
  }
  await goruntu("hikaye-final-sonuc");
  if ((await sayfa.getByRole("button", { name: /^(İleri|Sonuç)$/ }).count()) !== 0) hata("Son sayfada İleri düğmesi kalmış");
  const oduller = await sayfa.locator(".oduller li").count();
  if (oduller < 3) hata(`Finalde ${oduller} ödül var`);
  if ((await sayfa.locator(".siralama li").count()) !== 5) hata("Finalde ilk beş görünmüyor");
  console.log(`✓ Yol Hikâyesi oynandı: ${JSON.stringify(hikaye)}, ${oduller} ödül.`);

  // Şarkı Savaşı: iki takım, botlarla.
  host.gonder("oyun:lobiyeDon");
  await sayfa.locator(".faz-lobi").waitFor({ timeout: 5_000 });
  host.gonder("oda:ayar", { mod: "sarki", grupSayisi: 2, elSayisi: 3 });
  host.gonder("oda:botEkle");
  host.gonder("oda:botEkle");
  host.gonder("oda:karistir");
  await sayfa.locator(".mod-ad", { hasText: "Şarkı Savaşı" }).waitFor({ timeout: 5_000 });
  await sayfa.waitForTimeout(700);
  await goruntu("lobi-sarki");
  y = await host.istek("oyun:baslat");
  if (!y.tamam) hata(`Şarkı Savaşı başlamadı: ${y.hata}`);
  const sarki = await oyna("sarki");
  if (!(await sayfa.locator(".takim-sonucu").count())) hata("Şarkı Savaşı finalinde takım sonucu yok");
  console.log(`✓ Şarkı Savaşı oynandı: ${JSON.stringify(sarki)}.`);
  if (sayfaHatalari.length) hata(`Sayfa hataları: ${sayfaHatalari.join(" | ")}`);
  if (tasmalar.length) hata(`Ekrana sığmayan parçalar:\n  ${tasmalar.join("\n  ")}`);
  console.log(`✓ ${sira} ekran iki boyda denetlendi, hiçbiri taşmıyor.`);
} finally {
  await tarayici.close();
  for (const o of [host, ...arkadaslar]) o.kapat();
  await sunucu.kapat();
}
process.exit(0);

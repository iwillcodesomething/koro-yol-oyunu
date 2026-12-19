/// <reference lib="dom" />
/**
 * Tarayıcıyla uçtan uca deneme: "oda sahibinin telefonu" burada Node'da taklit edilir
 * (istemci dosyalarını sunar + /ws), gerçek bir Chrome sayfası QR bağlantısını açar,
 * odaya katılır, sayfayı yeniler, önce yirmi kişilik bir Yol Hikâyesi sonra bir Şarkı Savaşı oyununu baştan sona
 * gerçekten oynar (otobüs kararında oy verir, kahramanken seçer, kahramanı tahmin eder, kim kararında birini seçer,
 * sonuçları okur, finalde sonu ve yolculuğu sayfa sayfa okur; şarkı söyledik der, hakemlik yapar, mırıldanır).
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
    secimMs: 14_000,
    sonucMs: 6_000,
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
// Kalabalık otobüs: 3 kişi + tarayıcı + 16 bot = 20 oyuncu.
for (let i = 0; i < 16; i++) host.gonder("oda:botEkle");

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
  const sayac = { secim: 0, grup: 0, kahraman: 0, tahmin: 0, kim: 0, sonuc: 0, soyledik: 0, hakem: 0, bildi: 0 };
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
    } else if (faz === "secim" && !yapilan.has(anahtar)) {
      const etiket = ((await sayfa.locator(".soru-blok .etiket").textContent()) ?? "").trim();
      const tur = etiket.startsWith("Otobüs")
        ? "grup"
        : etiket.startsWith("Herkes")
          ? "kim"
          : etiket.startsWith("Kahraman sensin")
            ? "kahraman"
            : etiket.startsWith("Kahraman")
              ? "tahmin"
              : "izle";
      await birKezGoruntu(`${oyun}-secim-${tur}`, `${oyun}-secim-${tur}`, 600);
      const dugmeler = sayfa.locator(tur === "kim" ? ".kisi" : ".secenek");
      const n = await dugmeler.count();
      if (n) {
        await dugmeler.nth(sayac.secim % n).click();
        await sayfa.locator(".secili").first().waitFor({ timeout: 3_000 }).catch(() => {});
        sayac.secim += 1;
        sayac[tur as keyof typeof sayac] = (sayac[tur as keyof typeof sayac] ?? 0) + 1;
        await birKezGoruntu(`${oyun}-secti-${tur}`, `${oyun}-secim-${tur}-secti`, 200);
      }
      yapilan.add(anahtar);
    } else if (faz === "sonuc") {
      const sinif = (await sayfa.locator(".sonuc-ekrani").getAttribute("class").catch(() => "")) ?? "";
      const tur = sinif.match(/tur-(\w+)/)?.[1] ?? "";
      // Sonuç önce bir an bekletilir ("oylar sayılıyor"), sonra açılır.
      if (sinif.includes("bekliyor")) {
        await birKezGoruntu(`${oyun}-sonuc-bekliyor`, `${oyun}-sonuc-bekliyor`, 200);
        await sayfa.locator(".sonuc .hikaye-satiri").waitFor({ timeout: 4_000 }).catch(() => {});
        continue;
      }
      const satir = ((await sayfa.locator(".sonuc .hikaye-satiri").textContent({ timeout: 3_000 }).catch(() => "")) ?? "").trim();
      // Sahne tam o an değişiyorsa satır kaybolabilir; faz hâlâ sonuçsa ve ekran açıksa hata say.
      if (!satir && ((await durum()).faz !== "sonuc" || (await sayfa.locator(".sonuc-ekrani.bekliyor").count()) > 0)) continue;
      if (!satir || /[{}]/.test(satir)) {
        await goruntu(`${oyun}-sonuc-bozuk`);
        const ekran = ((await sayfa.locator(".uygulama").innerText().catch(() => "")) ?? "").replace(/\s+/g, " ");
        hata(`Sonuç satırı bozuk: ${JSON.stringify(satir)} (sınıf: ${sinif}; ekran: ${ekran.slice(0, 400)})`);
      }
      if (!yapilan.has(`sonuc${anahtar}`)) {
        yapilan.add(`sonuc${anahtar}`);
        sayac.sonuc += 1;
      }
      await birKezGoruntu(`${oyun}-sonuc-${tur}`, `${oyun}-sonuc-${tur}`, 900);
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
  await sayfa.locator('.lobi-kisi.ben[title="Tülay"]').waitFor({ timeout: 5_000 });
  console.log(`✓ Tarayıcı QR bağlantısıyla odaya katıldı (${host.son?.oyuncular.length} oyuncu).`);

  await sayfa.reload();
  await sayfa.locator('.lobi-kisi.ben[title="Tülay"]').waitFor({ timeout: 5_000 });
  console.log("✓ Sayfa yenilenince aynı odaya geri döndü.");
  await sayfa.waitForTimeout(600);
  await goruntu("lobi-hikaye");

  // Kişilik testi: on sekiz soru, sonra yol tipi.
  await sayfa.getByRole("button", { name: /Kişilik testi/ }).click();
  await sayfa.locator(".test-ekrani .secenek").first().waitFor({ timeout: 3_000 });
  await goruntu("test-soru");
  for (let i = 0; i < 30 && (await sayfa.locator(".test-ekrani .secenek").count()); i++) {
    await sayfa.locator(".test-ekrani .secenek").nth(i % 4).click();
    await sayfa.waitForTimeout(60);
  }
  const tipAdi = ((await sayfa.locator(".tip-ad").textContent({ timeout: 3_000 })) ?? "").trim();
  if (!tipAdi || tipAdi === "Yarım kaldı") hata(`Test sonucu çıkmadı: ${tipAdi}`);
  await goruntu("test-sonuc");
  await sayfa.getByRole("button", { name: "Tamam", exact: true }).click();
  await sayfa.locator(".lobi-araclar", { hasText: `Tipin: ${tipAdi}` }).waitFor({ timeout: 3_000 });
  await sayfa.locator(".testli-sayi", { hasText: /^1\// }).waitFor({ timeout: 3_000 });
  console.log(`✓ Kişilik testi çözüldü: ${tipAdi}.`);

  // Koro defteri: üç kayıt, biri kendisi hakkında.
  await sayfa.getByRole("button", { name: /Koro defteri/ }).click();
  await sayfa.locator(".defter-ekrani").waitFor({ timeout: 3_000 });
  await goruntu("defter-bos");
  const yaz = async (tur: string, metin: string, kisi?: string) => {
    await sayfa.getByRole("button", { name: tur, exact: true }).click();
    await sayfa.locator(".defter-girdi").first().fill(metin);
    if (kisi) await sayfa.locator(".defter-girdi").nth(1).fill(kisi);
    const once = await sayfa.locator(".defter-oge").count();
    await sayfa.getByRole("button", { name: "Deftere yaz" }).click();
    try {
      await sayfa.waitForFunction((n) => document.querySelectorAll(".defter-oge").length > n, once, { timeout: 5_000 });
    } catch {
      const ekran = await sayfa.locator(".defter-ekrani").innerText();
      hata(`"${metin}" deftere eklenmedi. Ekran: ${ekran.replace(/\s+/g, " ").slice(0, 300)}`);
    }
  };
  await yaz("Söz", "Hadi kızılcık tınlatalım", "Şef");
  await yaz("Huy", "Tülay her molada herkese çay ısmarlar");
  await yaz("Anı", "Geçen yıl otobüs yanlış şehre gitti");
  const kayitlar = await sayfa.locator(".defter-oge").count();
  if (kayitlar < 3) hata(`Defterde ${kayitlar} kayıt görünüyor, 3 bekleniyordu`);
  await goruntu("defter-dolu");
  await sayfa.getByRole("button", { name: "Lobiye dön" }).click();
  await sayfa.locator(".lobi-araclar", { hasText: "3 kayıt" }).waitFor({ timeout: 3_000 });
  console.log("✓ Koro defterine yazıldı.");

  let y = await host.istek("oyun:baslat");
  if (!y.tamam) hata(`Yol Hikâyesi başlamadı: ${y.hata}`);
  const hikaye = await oyna("hikaye");
  if (hikaye.secim < 4 || hikaye.sonuc < 4) hata(`Tarayıcı Yol Hikâyesi oynayamadı: ${JSON.stringify(hikaye)}`);
  const noktalar = await sayfa.locator(".sayfa-noktalari span").count();
  // Son, 5 sahne (doruğun devamı varsa 6), dilekler, benim yolculuğum ve puanlar.
  if (noktalar !== 9 && noktalar !== 10) hata(`Finalde ${noktalar} sayfa var, 9 ya da 10 bekleniyordu`);
  const sahneSayfasi = noktalar - 4;
  const sonBaslik = ((await sayfa.locator(".son-baslik").textContent()) ?? "").trim();
  const sonSatirlar = await sayfa.locator(".son-sayfa .hikaye-satiri").allTextContents();
  if (!sonBaslik || !sonSatirlar.length || sonSatirlar.some((x) => /[{}]/.test(x))) hata(`Son sayfası bozuk: ${sonBaslik} ${JSON.stringify(sonSatirlar)}`);
  await sayfa.getByRole("button", { name: "Yolculuğu oku", exact: true }).click();
  await sayfa.waitForTimeout(250);
  const ileri = () => sayfa.getByRole("button", { name: /^(İleri|Puanlar|Dilekleri aç)$/ }).click();
  for (let i = 1; i <= sahneSayfasi; i++) {
    const satirlar = await sayfa.locator(".sayfa .hikaye-satiri").allTextContents();
    const karar = ((await sayfa.locator(".sayfa .karar").textContent().catch(() => "")) ?? "").trim();
    if (satirlar.length < 2 || satirlar.some((x) => /[{}]/.test(x)) || !karar) hata(`Final sayfası ${i}: ${JSON.stringify(satirlar)} karar: ${karar}`);
    if (i <= 2) await goruntu(`hikaye-final-sayfa-${i}`);
    await ileri();
    await sayfa.waitForTimeout(250);
  }
  const dilekler = await sayfa.locator(".dilekler li").count();
  if (!dilekler || !(await sayfa.locator(".dilekler li.ben").count())) hata(`Dilekler sayfasında benim dileğim yok (${dilekler} satır)`);
  await goruntu("hikaye-final-dilekler");
  await ileri();
  await sayfa.waitForTimeout(250);
  const benimTip = ((await sayfa.locator(".benim-sayfam .son-baslik").textContent().catch(() => "")) ?? "").trim();
  if (benimTip !== tipAdi) hata(`Kişisel sayfada tip ${benimTip}, testte ${tipAdi} çıkmıştı`);
  const kapanis = ((await sayfa.locator(".benim-sayfam .hikaye-satiri").textContent()) ?? "").trim();
  if (!kapanis || /[{}]/.test(kapanis)) hata(`Kişisel kapanış bozuk: ${kapanis}`);
  await goruntu("hikaye-final-benim");
  await ileri();
  await sayfa.waitForTimeout(250);
  await goruntu("hikaye-final-sonuc");
  if ((await sayfa.getByRole("button", { name: /^(İleri|Puanlar|Dilekleri aç)$/ }).count()) !== 0) hata("Son sayfada İleri düğmesi kalmış");
  const oduller = await sayfa.locator(".oduller li").count();
  if (oduller < 3) hata(`Finalde ${oduller} ödül var`);
  if ((await sayfa.locator(".siralama li").count()) !== 5) hata("Finalde ilk beş görünmüyor");
  console.log(`✓ Yol Hikâyesi oynandı: ${JSON.stringify(hikaye)}, ${oduller} ödül, son: ${sonBaslik}.`);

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

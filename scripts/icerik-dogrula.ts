/**
 * content/ klasörünü zod şeması, tekrar ve şablon denetimiyle doğrular; tekrarı ölçer. CI'da çalışır.
 * Kullanım: pnpm icerik:dogrula [--rapor]
 */
import { icerikSayilari, Rng, sahneSec } from "@yol/motor";
import { icerikDenetleDizin, icerikDizininiBul } from "@yol/motor/node";

const dizin = icerikDizininiBul(process.cwd());
const sonuc = icerikDenetleDizin(dizin);

if (!sonuc.icerik) {
  console.error(`❌ İçerik geçersiz: ${sonuc.hatalar.length} hata`);
  for (const h of sonuc.hatalar) console.error(`  - ${h}`);
  process.exit(1);
}
const icerik = sonuc.icerik;

// Yazım: şarkı kelimeleri büyük harfle başlar, sonunda noktalama yok. Hiçbir metinde uzun tire yok.
for (const k of icerik.sarkiKelimeleri) {
  if (k !== k.trim() || /[.!?,;:]$/.test(k)) {
    console.error(`❌ Yazım sorunu: "${k}"`);
    process.exit(1);
  }
}
const butunMetin = JSON.stringify([icerik.sahneler, icerik.roller, icerik.hikaye]);
if (/[—–]/.test(butunMetin)) {
  console.error("❌ İçerikte uzun tire var");
  process.exit(1);
}

// Tekrar ölçümü: rastgele iki oyun aynı sahne dizisine (aynı sırayla aynı yerlere) denk gelir mi?
// Aynı sahneler farklı unvan, görev, ters köşe ve satırlarla gelir; bu ölçü en kötü durumdur.
const OYUN = 10_000;
const BOLUM = 4;
const oyunlar: number[][] = [];
for (let i = 0; i < OYUN; i++) {
  const s = sahneSec(Rng.tohumdan(`olcum-${i}`), icerik.sahneler, BOLUM, new Set());
  if (new Set(s).size !== BOLUM) {
    console.error("❌ Aynı oyunda sahne tekrar etti");
    process.exit(1);
  }
  oyunlar.push(s);
}
const CIFT = 50_000;
const r = Rng.tohumdan("ciftler");
let ayniSet = 0;
let benzer = 0;
for (let i = 0; i < CIFT; i++) {
  const x = r.sec(oyunlar);
  const y = r.sec(oyunlar);
  const a = new Set(x);
  const ortak = y.filter((v) => a.has(v)).length;
  if (ortak === BOLUM) ayniSet++;
  if (ortak > BOLUM / 2) benzer++;
}
const ayniOran = ayniSet / CIFT;
const benzerOran = benzer / CIFT;
if (ayniOran > 0.01 || benzerOran > 0.01) {
  console.error(`❌ Oyunlar birbirine çok benziyor: aynı set ${(ayniOran * 100).toFixed(3)}%, yarıdan fazlası ortak ${(benzerOran * 100).toFixed(3)}% (en fazla 1%)`);
  process.exit(1);
}

console.log("✅ İçerik geçerli.");
if (process.argv.includes("--rapor")) {
  for (const [k, v] of Object.entries(icerikSayilari(icerik))) console.log(`  ${k}: ${v}`);
  console.log(`  Rastgele iki oyunda dört sahnenin hepsi aynı: ${(ayniOran * 100).toFixed(3)}%`);
  console.log(`  Rastgele iki oyunda sahnelerin yarıdan fazlası ortak: ${(benzerOran * 100).toFixed(3)}%`);
}

/**
 * content/ klasörünü zod şeması, tekrar ve şablon denetimiyle doğrular; tekrarı ölçer. CI'da çalışır.
 * Kullanım: pnpm icerik:dogrula [--rapor]
 */
import { durakPlani, icerikSayilari, Rng, soruSec, soruTurPlani } from "@yol/motor";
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
const butunMetin = JSON.stringify([icerik.duraklar, icerik.tanisma]);
if (/[—–]/.test(butunMetin)) {
  console.error("❌ İçerikte uzun tire var");
  process.exit(1);
}

// Tekrar ölçümü: rastgele iki oyun aynı duraklarda aynı soruları sorar mı?
// Sorular oyuncuların kendisi hakkında olduğu için cevaplar her grupta başka çıkar; bu ölçü en kötü durumdur.
const OYUN = 10_000;
const DURAK_SAYISI = 8;
const oyunlar: string[][] = [];
for (let i = 0; i < OYUN; i++) {
  const r = Rng.tohumdan(`olcum-${i}`);
  const plan = durakPlani(r, icerik.duraklar, DURAK_SAYISI, new Set());
  if (new Set(plan).size !== plan.length) {
    console.error("❌ Aynı oyunda durak tekrar etti");
    process.exit(1);
  }
  const turler = soruTurPlani(r, plan.length, 6);
  oyunlar.push(plan.map((d, j) => {
    const durak = icerik.duraklar[d]!;
    return `${durak.id}:${soruSec(r, durak, turler[j]!).soru}`;
  }));
}
const CIFT = 50_000;
const r = Rng.tohumdan("ciftler");
let ayniSet = 0;
let benzer = 0;
for (let i = 0; i < CIFT; i++) {
  const x = r.sec(oyunlar);
  const y = r.sec(oyunlar);
  if (x === y) continue;
  const a = new Set(x);
  const ortak = y.filter((v) => a.has(v)).length;
  if (ortak === y.length) ayniSet++;
  if (ortak > y.length / 2) benzer++;
}
const ayniOran = ayniSet / CIFT;
const benzerOran = benzer / CIFT;
if (ayniOran > 0.01 || benzerOran > 0.01) {
  console.error(`❌ Oyunlar birbirine çok benziyor: aynı oyun ${(ayniOran * 100).toFixed(3)}%, soruların yarıdan fazlası ortak ${(benzerOran * 100).toFixed(3)}% (en fazla 1%)`);
  process.exit(1);
}

console.log("✅ İçerik geçerli.");
if (process.argv.includes("--rapor")) {
  for (const [k, v] of Object.entries(icerikSayilari(icerik))) console.log(`  ${k}: ${v}`);
  console.log(`  Rastgele iki oyunda bütün sorular aynı: ${(ayniOran * 100).toFixed(3)}%`);
  console.log(`  Rastgele iki oyunda soruların yarıdan fazlası ortak: ${(benzerOran * 100).toFixed(3)}%`);
}

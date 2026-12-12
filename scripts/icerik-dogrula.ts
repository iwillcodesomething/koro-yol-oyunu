/**
 * content/ klasörünü zod şeması ve tekrar denetimiyle doğrular; tekrarı ölçer. CI'da çalışır.
 * Kullanım: pnpm icerik:dogrula [--rapor]
 */
import { hainEliKur, icerikSayilari, Rng } from "@yol/motor";
import { icerikDenetleDizin, icerikDizininiBul } from "@yol/motor/node";

const dizin = icerikDizininiBul(process.cwd());
const sonuc = icerikDenetleDizin(dizin);

if (!sonuc.icerik) {
  console.error(`❌ İçerik geçersiz: ${sonuc.hatalar.length} hata`);
  for (const h of sonuc.hatalar) console.error(`  - ${h}`);
  process.exit(1);
}
const icerik = sonuc.icerik;

// Yazım: kelimeler büyük harfle başlar, sonunda noktalama yok, uzun tire yok.
const tumKelimeler = [...icerik.kategoriler.flatMap((k) => k.kelimeler), ...icerik.sarkiKelimeleri];
for (const k of tumKelimeler) {
  if (k !== k.trim() || /[.!?,;:—]$/.test(k) || k.includes("—")) {
    console.error(`❌ Yazım sorunu: "${k}"`);
    process.exit(1);
  }
}

// Tekrar ölçümü: 10.000 rastgele 5 ellik Hain Kim oyununda iki oyunun aynı kelime setine denk gelme oranı.
const masa = [Array.from({ length: 8 }, (_, i) => `o${i}`)];
const setler = new Map<string, number>();
const OYUN = 10_000;
let oyunIciTekrar = 0;
for (let i = 0; i < OYUN; i++) {
  const kullanilan = new Set<string>();
  const kelimeler: string[] = [];
  for (let el = 0; el < 5; el++) {
    const [plan] = hainEliKur(Rng.tohumdan(`olcum-${i}/${el}`), masa, icerik, [], kullanilan);
    if (kullanilan.has(plan!.kelime)) oyunIciTekrar++;
    kullanilan.add(plan!.kelime);
    kelimeler.push(plan!.kelime);
  }
  const anahtar = kelimeler.sort().join(",");
  setler.set(anahtar, (setler.get(anahtar) ?? 0) + 1);
}
const tekrarlanan = [...setler.values()].filter((n) => n > 1).reduce((a, n) => a + n - 1, 0);
const oran = tekrarlanan / OYUN;
if (oran > 0.01) {
  console.error(`❌ Tekrar oranı yüksek: ${(oran * 100).toFixed(2)}% (en fazla 1%)`);
  process.exit(1);
}
if (oyunIciTekrar > 0) {
  console.error(`❌ Aynı oyunda kelime tekrar etti: ${oyunIciTekrar} kez`);
  process.exit(1);
}

console.log("✅ İçerik geçerli.");
if (process.argv.includes("--rapor")) {
  for (const [k, v] of Object.entries(icerikSayilari(icerik))) console.log(`  ${k}: ${v}`);
  console.log(`  ${OYUN} oyunda aynı kelime setine denk gelen: ${tekrarlanan} (${(oran * 100).toFixed(2)}%)`);
}

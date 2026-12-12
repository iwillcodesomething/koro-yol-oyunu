/**
 * content/ klasörünü zod şeması ve tekrar denetimiyle doğrular; tekrar oranını ölçer. CI'da çalışır.
 * Kullanım: pnpm icerik:dogrula [--rapor]
 */
import { icerikSayilari, planKur } from "@yol/motor";
import { icerikDenetleDizin, icerikDizininiBul } from "@yol/motor/node";

const dizin = icerikDizininiBul(process.cwd());
const sonuc = icerikDenetleDizin(dizin);

if (!sonuc.icerik) {
  console.error(`❌ İçerik geçersiz: ${sonuc.hatalar.length} hata`);
  for (const h of sonuc.hatalar) console.error(`  - ${h}`);
  process.exit(1);
}
const icerik = sonuc.icerik;

// Kalıplarda adın arkasına ek gelirse (ör. {ad}'a) bazı adlarda yanlış okunur.
for (const k of [...icerik.kimYapar.map((s) => s.destan), ...icerik.itiraflar]) {
  if (/\{ad\}'/.test(k)) {
    console.error(`❌ Ada ek gelmiş: ${k}`);
    process.exit(1);
  }
}

// Tekrar ölçümü: 10.000 rastgele oyunda iki oyunun aynı soru setine denk gelme oranı.
const oyuncular = Array.from({ length: 8 }, (_, i) => `o${i}`);
const setler = new Map<string, number>();
const OYUN = 10_000;
for (let i = 0; i < OYUN; i++) {
  const anahtar = planKur(icerik, oyuncular, 7, `olcum-${i}`).turlar.map((t) => t.soruId).sort().join(",");
  setler.set(anahtar, (setler.get(anahtar) ?? 0) + 1);
}
const tekrarlanan = [...setler.values()].filter((n) => n > 1).reduce((a, n) => a + n - 1, 0);
const oran = tekrarlanan / OYUN;
if (oran > 0.01) {
  console.error(`❌ Tekrar oranı yüksek: ${(oran * 100).toFixed(2)}% (en fazla 1%)`);
  process.exit(1);
}

console.log("✅ İçerik geçerli.");
if (process.argv.includes("--rapor")) {
  for (const [k, v] of Object.entries(icerikSayilari(icerik))) console.log(`  ${k}: ${v}`);
  console.log(`  ${OYUN} oyunda aynı soru setine denk gelen: ${tekrarlanan} (${(oran * 100).toFixed(2)}%)`);
}

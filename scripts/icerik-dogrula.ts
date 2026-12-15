/**
 * content/ klasörünü zod şeması, tekrar, şablon ve dizi tutarlılığı denetimiyle doğrular. CI'da çalışır.
 * Kullanım: pnpm icerik:dogrula [--rapor]
 */
import { icerikSayilari } from "@yol/motor";
import { icerikDenetleDizin, icerikDizininiBul } from "@yol/motor/node";

const dizin = icerikDizininiBul(process.cwd());
const sonuc = icerikDenetleDizin(dizin);

if (!sonuc.icerik) {
  console.error(`❌ İçerik geçersiz: ${sonuc.hatalar.length} hata`);
  for (const h of sonuc.hatalar) console.error(`  - ${h}`);
  process.exit(1);
}
const icerik = sonuc.icerik;

for (const k of icerik.sarkiKelimeleri) {
  if (k !== k.trim() || /[.!?,;:]$/.test(k)) {
    console.error(`❌ Yazım sorunu: "${k}"`);
    process.exit(1);
  }
}
if (/[—–]/.test(JSON.stringify(icerik.dizi))) {
  console.error("❌ İçerikte uzun tire var");
  process.exit(1);
}

console.log("✓ İçerik geçerli.");
if (process.argv.includes("--rapor")) console.table(icerikSayilari(icerik));

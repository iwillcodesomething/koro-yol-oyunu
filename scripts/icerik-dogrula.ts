/**
 * content/ klasörünü zod şeması ve şablon denetimiyle doğrular. CI'da çalışır.
 * Kullanım: pnpm icerik:dogrula [--rapor]
 */
import { icerikSayilari, oyunuSimuleEt } from "@yol/motor";
import { icerikDenetleDizin, icerikDizininiBul } from "@yol/motor/node";

const dizin = icerikDizininiBul(process.cwd());
const sonuc = icerikDenetleDizin(dizin);

if (!sonuc.icerik) {
  console.error(`❌ İçerik geçersiz: ${sonuc.hatalar.length} hata`);
  for (const h of sonuc.hatalar) console.error(`  - ${h}`);
  process.exit(1);
}

// Her senaryonun her şablonunu en az bir kez genişletebildiğimizden emin olmak için kısa bir simülasyon.
const icerik = sonuc.icerik;
const oyuncular = ["Ayşe", "Burak", "Gül", "Ufuk", "Nur", "İlker", "Can", "Öykü"].map((ad, i) => ({ id: `o${i}`, ad }));
for (const senaryo of icerik.senaryolar) {
  for (let i = 0; i < 200; i++) {
    const d = oyunuSimuleEt(icerik, { tohum: `dogrulama-${senaryo.id}-${i}`, turSayisi: 10, senaryoId: senaryo.id }, oyuncular);
    const tum = d.hikaye.map((h) => h.metin).join(" ");
    if (/[#{}]/.test(tum)) {
      console.error(`❌ Genişletilmemiş simge kaldı (${senaryo.id}, tohum ${i}): ${tum}`);
      process.exit(1);
    }
  }
}

console.log("✅ İçerik geçerli.");
if (process.argv.includes("--rapor")) {
  for (const [k, v] of Object.entries(icerikSayilari(icerik))) console.log(`  ${k}: ${v}`);
}

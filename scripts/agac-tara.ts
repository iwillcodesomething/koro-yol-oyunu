/**
 * Hikâye ağacını tarar: erişilemeyen sahne ve sonlar, kırık geçişler, çıkmaz dallar. CI'da çalışır.
 * Kullanım: pnpm agac [--benzetim 2000]
 */
import { SAHNE } from "@yol/protokol";
import { agacTara } from "@yol/motor";
import { icerikYukle } from "@yol/motor/node";

const i = process.argv.indexOf("--benzetim");
const benzetim = i >= 0 ? Number(process.argv[i + 1]) : 1000;
const icerik = icerikYukle();
const bas = Date.now();
const r = agacTara(icerik.dizi, { enAz: SAHNE.enAz, enCok: SAHNE.enCok, benzetim }, icerik.kisilik);
const sure = ((Date.now() - bas) / 1000).toFixed(1);
const ist = r.istatistik;
console.log(`Hikâye ağacı: ${ist.sahne} sahne, ${ist.secenek} seçenek, ${ist.son} son, ${ist.bayrak} bayrak (${sure} sn).`);
console.log(`Oyun sonundaki durum sayıları: ${Object.entries(ist.durumlar).map(([t, n]) => `${t} sahne → ${n}`).join(", ")}`);
if (ist.benzetim) {
  const b = ist.benzetim;
  const yuzde = (x: number) => `%${(x * 100).toFixed(1)}`;
  console.log(`Benzetim (${b.oyun} oyun): sahnelerin ${yuzde(b.sahne)}, seçeneklerin ${yuzde(b.secenek)}, sonların ${yuzde(b.son)} göründü; devam kaybı ${yuzde(b.devamKaybi)}.`);
}
for (const u of r.uyarilar) console.log(`  uyarı: ${u}`);
if (r.hatalar.length) {
  console.error(`✗ Hikâye ağacında ${r.hatalar.length} sorun:`);
  for (const h of r.hatalar) console.error(`  - ${h}`);
  process.exit(1);
}
console.log("✓ Hikâye ağacında çıkmaz, kırık geçiş ya da erişilemeyen dal yok.");

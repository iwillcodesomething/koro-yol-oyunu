// İstemci paketinin (JS + CSS) toplamı 1 MB'ı geçmesin: otobüste zayıf mobil bağlantı var.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const SINIR = 1024 * 1024;
const dizin = "apps/istemci/dist/assets";
let toplam = 0;
for (const ad of readdirSync(dizin)) {
  if (/\.(js|css)$/.test(ad)) toplam += statSync(join(dizin, ad)).size;
}
const kb = (toplam / 1024).toFixed(1);
if (toplam > SINIR) {
  console.error(`✗ İstemci paketi ${kb} KB, sınır 1024 KB.`);
  process.exit(1);
}
console.log(`✓ İstemci paketi ${kb} KB (sınır 1024 KB).`);

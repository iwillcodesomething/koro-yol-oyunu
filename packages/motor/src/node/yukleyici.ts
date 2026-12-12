/**
 * content/ klasörünü diskten okur ve denetler. Yalnızca Node ortamında kullanılır.
 *
 * Beklenen yapı:
 *   content/doldur.json         DoldurSorusu[]
 *   content/kim-yapar.json      KimYaparSorusu[]
 *   content/kim-yazdi.json      KimYazdiSorusu[]
 *   content/yol.json            { duraklar, acilislar, kapanislar, itiraflar }
 *   content/unvanlar.json       string[]
 *   content/emojiler.json       string[]
 *   content/bot-cevaplari.json  string[]
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hamIcerikBirlestir, icerikDenetle, type DenetimSonucu, type Icerik } from "../icerik";

export { hamIcerikBirlestir };

function jsonOku(yol: string): unknown {
  try {
    return JSON.parse(readFileSync(yol, "utf8"));
  } catch (e) {
    throw new Error(`${yol} okunamadı: ${(e as Error).message}`, { cause: e });
  }
}

export function hamIcerikOku(dizin: string): unknown {
  return hamIcerikBirlestir({
    doldur: jsonOku(join(dizin, "doldur.json")),
    kimYapar: jsonOku(join(dizin, "kim-yapar.json")),
    kimYazdi: jsonOku(join(dizin, "kim-yazdi.json")),
    yol: jsonOku(join(dizin, "yol.json")),
    unvanlar: jsonOku(join(dizin, "unvanlar.json")),
    emojiler: jsonOku(join(dizin, "emojiler.json")),
    botCevaplari: jsonOku(join(dizin, "bot-cevaplari.json")),
  });
}

export function icerikDizininiBul(baslangic?: string): string {
  if (process.env.ICERIK_DIZINI) return resolve(process.env.ICERIK_DIZINI);
  let d = baslangic ?? dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i++) {
    const aday = join(d, "content");
    if (existsSync(join(aday, "doldur.json"))) return aday;
    const ust = dirname(d);
    if (ust === d) break;
    d = ust;
  }
  throw new Error("content/ klasörü bulunamadı. ICERIK_DIZINI ortam değişkenini ayarlayın.");
}

export function icerikDenetleDizin(dizin: string): DenetimSonucu {
  return icerikDenetle(hamIcerikOku(dizin));
}

/** İçeriği yükler; hata varsa fırlatır. */
export function icerikYukle(dizin = icerikDizininiBul()): Icerik {
  const sonuc = icerikDenetleDizin(dizin);
  if (!sonuc.icerik) {
    throw new Error(`İçerik geçersiz (${sonuc.hatalar.length} hata):\n- ${sonuc.hatalar.slice(0, 30).join("\n- ")}`);
  }
  return sonuc.icerik;
}

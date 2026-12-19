/**
 * content/ klasörünü diskten okur ve denetler. Yalnızca Node ortamında kullanılır.
 *
 * Beklenen yapı:
 *   content/dizi.json               { bayraklar, sahneler, sonlar }  (Yol Hikâyesi, dallanan hikâye)
 *   content/kisilik.json            { eksenler, sorular, tipler, dilekler, dilekSonu }  (kişilik testi)
 *   content/koro.json               { soz, sozHerkes, huy, ani, koroSahnesi }  (gönderme defteri şablonları)
 *   content/sarki-kelimeleri.json   string[]                      (Şarkı Savaşı)
 *   content/sarkilar.json           { ad, sanatci }[]             (Mırıldan)
 *   content/emojiler.json           string[]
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
    dizi: jsonOku(join(dizin, "dizi.json")),
    kisilik: jsonOku(join(dizin, "kisilik.json")),
    koro: jsonOku(join(dizin, "koro.json")),
    sarkiKelimeleri: jsonOku(join(dizin, "sarki-kelimeleri.json")),
    sarkilar: jsonOku(join(dizin, "sarkilar.json")),
    emojiler: jsonOku(join(dizin, "emojiler.json")),
  });
}

export function icerikDizininiBul(baslangic?: string): string {
  if (process.env.ICERIK_DIZINI) return resolve(process.env.ICERIK_DIZINI);
  let d = baslangic ?? dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i++) {
    const aday = join(d, "content");
    if (existsSync(join(aday, "dizi.json"))) return aday;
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

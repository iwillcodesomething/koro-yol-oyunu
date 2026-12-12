/**
 * content/ klasörünü diskten okur ve denetler. Yalnızca Node ortamında kullanılır.
 *
 * Beklenen yapı:
 *   content/karakterler/arketipler.json      Arketip[]
 *   content/karakterler/tuhafliklar.json     Tuhaflik[]
 *   content/karakterler/gizli-hedefler.json  GizliHedef[]
 *   content/eylemler.json                    Eylem[]
 *   content/sozluk.json                      { havuzAdi: string[] }
 *   content/senaryolar/*.json                Senaryo (her dosya bir senaryo)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { icerikDenetle, type DenetimSonucu } from "../icerik/denetle";
import type { Icerik } from "../icerik/sema";

function jsonOku(yol: string): unknown {
  try {
    return JSON.parse(readFileSync(yol, "utf8"));
  } catch (e) {
    throw new Error(`${yol} okunamadı: ${(e as Error).message}`, { cause: e });
  }
}

export function hamIcerikOku(dizin: string): unknown {
  const senaryoDizini = join(dizin, "senaryolar");
  const senaryolar = readdirSync(senaryoDizini)
    .filter((d) => d.endsWith(".json"))
    .sort()
    .map((d) => jsonOku(join(senaryoDizini, d)));
  return {
    arketipler: jsonOku(join(dizin, "karakterler", "arketipler.json")),
    tuhafliklar: jsonOku(join(dizin, "karakterler", "tuhafliklar.json")),
    gizliHedefler: jsonOku(join(dizin, "karakterler", "gizli-hedefler.json")),
    eylemler: jsonOku(join(dizin, "eylemler.json")),
    sozluk: jsonOku(join(dizin, "sozluk.json")),
    senaryolar,
  };
}

export function icerikDizininiBul(baslangic?: string): string {
  if (process.env.ICERIK_DIZINI) return resolve(process.env.ICERIK_DIZINI);
  let d = baslangic ?? dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i++) {
    const aday = join(d, "content");
    if (existsSync(join(aday, "eylemler.json"))) return aday;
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

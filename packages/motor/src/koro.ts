/**
 * Koronun gönderme defteri: grubun kendi sözleri, huyları, anıları ve lakapları.
 * Oyuncular yazar, oda sahibinin telefonu saklar; oyun bunları şablonlarla sahnelere işler.
 */
import type { Koro, Sahne } from "./icerik";
import type { Rng } from "./rng";

export const GONDERME_TURLERI = ["soz", "huy", "ani", "lakap"] as const;
export type GondermeTuru = (typeof GONDERME_TURLERI)[number];

export interface Gonderme {
  tur: GondermeTuru;
  /** soz: söylenen söz; huy ve ani: tam cümle; lakap: lakap. */
  metin: string;
  /** soz: sözün sahibi (boşsa herkesin sözü); lakap: lakabın sahibi. Ad olarak. */
  kisi?: string;
}

export const GONDERME_UZUNLUGU = 120;

/** Sözü tırnak içine koymaya hazırlar: baştaki ve sondaki tırnak ve noktalama gider. */
function sozHazirla(m: string): string {
  return m.replace(/^["'“”‘’«»\s]+|["'“”‘’«»\s.!?,;:]+$/g, "");
}

/** Cümleyi büyük harfle başlatıp noktayla bitirir. */
function cumleHazirla(m: string): string {
  const t = m.trim().replace(/^./, (c) => c.toLocaleUpperCase("tr-TR"));
  return /[.!?…]$/.test(t) ? t : `${t}.`;
}

/** Şablondaki {m} ve {a} yerlerini doldurur; ötekiler (ad yer tutucuları) sonra doldurulsun diye kalır. */
export function gondermeYerlestir(sablon: string, g: Gonderme): string {
  const m = g.tur === "soz" ? sozHazirla(g.metin) : cumleHazirla(g.metin);
  return sablon.replace(/\{m\}/g, () => m).replace(/\{a\}/g, () => g.kisi ?? "biri");
}

/** Sahnenin anlatımına eklenecek satırın şablonu ({k} {r} {s} oda doldurur). Lakap satır olmaz. */
export function gondermeSablonu(rng: Rng, koro: Koro, g: Gonderme): string | undefined {
  if (g.tur === "lakap") return undefined;
  const havuz = g.tur === "soz" ? (g.kisi ? koro.soz : koro.sozHerkes) : koro[g.tur];
  return gondermeYerlestir(rng.sec(havuz), g);
}

/** Herkesin birini seçtiği koro sahnesi: söz ya da anıdan. Dizideki sahneler gibi oynanır. */
export function koroSahnesi(rng: Rng, koro: Koro, g: Gonderme, no: number): Sahne | undefined {
  if (g.tur !== "soz" && g.tur !== "ani") return undefined;
  const havuz = koro.koroSahnesi.filter((s) => s.tur === g.tur);
  if (!havuz.length) return undefined;
  const s = rng.sec(havuz);
  const yerlestir = (m: string) => gondermeYerlestir(m, g);
  return {
    id: `koro-${no}`,
    bolum: "yol",
    yer: "Koronun defterinden",
    resim: "koro",
    anlatim: [yerlestir(s.anlatim), yerlestir(s.anlatim)],
    secim: { tur: "kim", soru: yerlestir(s.soru), sonuc: yerlestir(s.sonuc) },
  } as Sahne;
}

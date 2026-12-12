/**
 * İçerik şeması ve denetimi. Bütün metinler content/ klasöründe; kod metin üretmez.
 */
import { z } from "zod";

const kisa = (en: number) => z.string().trim().min(1).max(en);

export const KelimeKategorisi = z.object({
  kategori: kisa(24),
  /** Hain Kim kelimeleri. Hain, yakalanırsa bu kategoriden 6 seçenek arasından tahmin eder. */
  kelimeler: z.array(kisa(22)).min(12),
});

export const Sarki = z.object({
  ad: kisa(40),
  sanatci: kisa(40),
});

export const IcerikSemasi = z.object({
  kategoriler: z.array(KelimeKategorisi).min(8),
  /** Şarkı Savaşı: içinde geçen bir şarkı dizesi söylenecek kelimeler. */
  sarkiKelimeleri: z.array(kisa(22)).min(60),
  /** Mırıldan: herkesin bildiği şarkılar. */
  sarkilar: z.array(Sarki).min(40),
  emojiler: z.array(z.string().min(1).max(8)).min(40),
});

export type Icerik = z.infer<typeof IcerikSemasi>;
export type KelimeKategorisi = z.infer<typeof KelimeKategorisi>;
export type Sarki = z.infer<typeof Sarki>;

export interface DenetimSonucu {
  icerik?: Icerik;
  hatalar: string[];
}

const anahtar = (m: string) => m.toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();

/** Şemayı ve tekrar eden metinleri denetler. */
export function icerikDenetle(ham: unknown): DenetimSonucu {
  const p = IcerikSemasi.safeParse(ham);
  if (!p.success) {
    return { hatalar: p.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) };
  }
  const icerik = p.data;
  const hatalar: string[] = [];
  const tekrar = (alan: string, liste: readonly string[]) => {
    const gorulen = new Map<string, string>();
    for (const m of liste) {
      const a = anahtar(m);
      const onceki = gorulen.get(a);
      if (onceki) hatalar.push(`${alan}: tekrar eden metin "${m}"`);
      else gorulen.set(a, m);
    }
  };
  tekrar("kategoriler", icerik.kategoriler.map((k) => k.kategori));
  tekrar("kelimeler", icerik.kategoriler.flatMap((k) => k.kelimeler));
  tekrar("sarkiKelimeleri", icerik.sarkiKelimeleri);
  tekrar("sarkilar", icerik.sarkilar.map((s) => `${s.ad} / ${s.sanatci}`));
  if (new Set(icerik.emojiler).size !== icerik.emojiler.length) hatalar.push("tekrar eden emoji var");
  return hatalar.length ? { hatalar } : { icerik, hatalar };
}

export function icerikSayilari(i: Icerik): Record<string, number> {
  return {
    kategoriler: i.kategoriler.length,
    kelimeler: i.kategoriler.reduce((t, k) => t + k.kelimeler.length, 0),
    sarkiKelimeleri: i.sarkiKelimeleri.length,
    sarkilar: i.sarkilar.length,
    emojiler: i.emojiler.length,
  };
}

/** Dosyaları tek nesnede birleştirir; sunucu (node/yukleyici) ve telefondaki oda aynı birleştirmeyi kullanır. */
export function hamIcerikBirlestir(d: { kelimeler: unknown; sarkiKelimeleri: unknown; sarkilar: unknown; emojiler: unknown }): unknown {
  return { kategoriler: d.kelimeler, sarkiKelimeleri: d.sarkiKelimeleri, sarkilar: d.sarkilar, emojiler: d.emojiler };
}

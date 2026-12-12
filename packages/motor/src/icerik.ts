/**
 * İçerik şeması ve denetimi. Bütün metinler content/ klasöründe; kod metin üretmez,
 * yalnızca oyuncuların cevaplarını bu kalıplara yerleştirir.
 */
import { z } from "zod";

/** Doldur sorusundaki boşluk işareti. */
export const BOSLUK = "___";

const kimlik = z.string().regex(/^[a-z0-9-]+$/, "kimlik küçük harf, rakam ve tire olmalı");
const kisa = (en: number) => z.string().trim().min(2).max(en);

export const DoldurSorusu = z.object({
  id: kimlik,
  soru: kisa(110).refine((s) => s.split(BOSLUK).length === 2, `tam bir ${BOSLUK} olmalı`),
});

export const KimYaparSorusu = z.object({
  id: kimlik,
  soru: kisa(90),
  /** Kazananın aldığı rozet. */
  rozet: kisa(32),
  /** Destan satırı; {ad} kazananın adı (yalın hâlde). */
  destan: kisa(120).refine((s) => s.includes("{ad}"), "{ad} içermeli"),
});

export const KimYazdiSorusu = z.object({
  id: kimlik,
  soru: kisa(90),
});

export const IcerikSemasi = z.object({
  doldur: z.array(DoldurSorusu).min(10),
  kimYapar: z.array(KimYaparSorusu).min(10),
  kimYazdi: z.array(KimYazdiSorusu).min(10),
  /** Durak tabelaları. */
  duraklar: z.array(kisa(40)).min(12),
  unvanlar: z.array(kisa(32)).min(40),
  emojiler: z.array(z.string().min(1).max(8)).min(40),
  /** Botların ve boş kalan yerlerin cevapları. */
  botCevaplari: z.array(kisa(48)).min(30),
  acilislar: z.array(kisa(140)).min(3),
  kapanislar: z.array(kisa(140)).min(3),
  /** Kim yazdı destan satırı; {ad} ve {cevap} içerir. */
  itiraflar: z.array(kisa(120).refine((s) => s.includes("{ad}") && s.includes("{cevap}"), "{ad} ve {cevap} içermeli")).min(3),
});

export type Icerik = z.infer<typeof IcerikSemasi>;
export type DoldurSorusu = z.infer<typeof DoldurSorusu>;
export type KimYaparSorusu = z.infer<typeof KimYaparSorusu>;
export type KimYazdiSorusu = z.infer<typeof KimYazdiSorusu>;

export interface DenetimSonucu {
  icerik?: Icerik;
  hatalar: string[];
}

/** Şemayı, tekrar eden kimlikleri ve tekrar eden metinleri denetler. */
export function icerikDenetle(ham: unknown): DenetimSonucu {
  const p = IcerikSemasi.safeParse(ham);
  if (!p.success) {
    return { hatalar: p.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) };
  }
  const icerik = p.data;
  const hatalar: string[] = [];
  const kimlikler = new Set<string>();
  for (const s of [...icerik.doldur, ...icerik.kimYapar, ...icerik.kimYazdi]) {
    if (kimlikler.has(s.id)) hatalar.push(`tekrar eden kimlik: ${s.id}`);
    kimlikler.add(s.id);
  }
  const metinler = new Map<string, string>();
  const tekrar = (alan: string, liste: readonly string[]) => {
    for (const m of liste) {
      const anahtar = m.toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();
      const onceki = metinler.get(anahtar);
      if (onceki) hatalar.push(`tekrar eden metin (${onceki} / ${alan}): ${m}`);
      else metinler.set(anahtar, alan);
    }
  };
  tekrar("doldur", icerik.doldur.map((s) => s.soru));
  tekrar("kimYapar", icerik.kimYapar.map((s) => s.soru));
  tekrar("kimYazdi", icerik.kimYazdi.map((s) => s.soru));
  tekrar("duraklar", icerik.duraklar);
  tekrar("unvanlar", icerik.unvanlar);
  tekrar("botCevaplari", icerik.botCevaplari);
  if (new Set(icerik.emojiler).size !== icerik.emojiler.length) hatalar.push("tekrar eden emoji var");
  return hatalar.length ? { hatalar } : { icerik, hatalar };
}

export function icerikSayilari(i: Icerik): Record<string, number> {
  return {
    doldur: i.doldur.length,
    kimYapar: i.kimYapar.length,
    kimYazdi: i.kimYazdi.length,
    duraklar: i.duraklar.length,
    unvanlar: i.unvanlar.length,
    emojiler: i.emojiler.length,
    botCevaplari: i.botCevaplari.length,
    acilislar: i.acilislar.length,
    kapanislar: i.kapanislar.length,
    itiraflar: i.itiraflar.length,
  };
}

/** Dosyaları tek nesnede birleştirir; sunucu (node/yukleyici) ve telefondaki oda aynı birleştirmeyi kullanır. */
export function hamIcerikBirlestir(d: {
  doldur: unknown;
  kimYapar: unknown;
  kimYazdi: unknown;
  yol: unknown;
  unvanlar: unknown;
  emojiler: unknown;
  botCevaplari: unknown;
}): unknown {
  const yol = (d.yol ?? {}) as Record<string, unknown>;
  return {
    doldur: d.doldur,
    kimYapar: d.kimYapar,
    kimYazdi: d.kimYazdi,
    duraklar: yol.duraklar,
    acilislar: yol.acilislar,
    kapanislar: yol.kapanislar,
    itiraflar: yol.itiraflar,
    unvanlar: d.unvanlar,
    emojiler: d.emojiler,
    botCevaplari: d.botCevaplari,
  };
}


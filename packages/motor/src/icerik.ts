/**
 * İçerik şeması ve denetimi. Bütün metinler content/ klasöründe; kod metin üretmez.
 */
import { z } from "zod";
import { EKLER } from "./turkce";

const kisa = (en: number) => z.string().trim().min(1).max(en);

/** İstemcide çizimi olan sahne resimleri. Yeni bir yer eklemek için önce istemciye çizim eklenir. */
export const SAHNE_RESIMLERI = ["otobus", "yol", "mola", "benzinlik", "otel", "prova", "sahne", "yemek", "sehir", "doga", "kar", "pazar"] as const;
export type SahneResmi = (typeof SAHNE_RESIMLERI)[number];

export const SORU_TURLERI = ["kim", "sirala", "herkes"] as const;
export const ASAMALAR = ["kalkis", "yol", "varis"] as const;

export const SoruSemasi = z.object({
  tur: z.enum(SORU_TURLERI),
  /** Kaptanın sesli okuduğu soru. */
  soru: kisa(64),
  /** Sonuç satırı. {x} seçilen; sırala'da {y} ve {z} ikinci ve üçüncü; herkes'te {n} oy sayısı. */
  satir: kisa(160),
});

export const HamleSemasi = z.object({
  /** Yıldızın düğmesi. */
  metin: kisa(24),
  satir: kisa(160),
  /** Yıldız bir kişi de seçer: {k}. */
  kisi: z.boolean().optional(),
});

export const DurakSemasi = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  yer: kisa(24),
  resim: z.enum(SAHNE_RESIMLERI),
  asama: z.enum(ASAMALAR),
  /** Yolculuktaki sırası: küçük olan önce gelir. */
  saat: z.number().int().min(1).max(9),
  girisler: z.array(kisa(120)).min(1),
  sorular: z.array(SoruSemasi).min(4),
  hamleler: z.array(HamleSemasi).min(3),
});

export const Sarki = z.object({
  ad: kisa(40),
  sanatci: kisa(40),
});

export const IcerikSemasi = z.object({
  duraklar: z.array(DurakSemasi).min(30),
  tanisma: z.object({
    /** Oyun başında herkese sorulan, cevabı bir eşya olan sorular. */
    sorular: z.array(kisa(50)).min(4),
    /** Cevap vermeyen ya da bot için. */
    esyalar: z.array(kisa(30)).min(12),
  }),
  /** Şarkı Savaşı: içinde geçen bir şarkı dizesi söylenecek kelimeler. */
  sarkiKelimeleri: z.array(kisa(22)).min(60),
  /** Mırıldan: herkesin bildiği şarkılar. */
  sarkilar: z.array(Sarki).min(40),
  emojiler: z.array(z.string().min(1).max(8)).min(40),
});

export type Icerik = z.infer<typeof IcerikSemasi>;
export type Durak = z.infer<typeof DurakSemasi>;
export type Soru = z.infer<typeof SoruSemasi>;
export type Sarki = z.infer<typeof Sarki>;

export interface DenetimSonucu {
  icerik?: Icerik;
  hatalar: string[];
}

const anahtar = (m: string) => m.toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();

/** Şablondaki {ad} ya da {ad:ek} yerlerini bulur. */
export function yerTutucular(sablon: string): { ad: string; ek?: string }[] {
  return [...sablon.matchAll(/\{([a-z]+)(?::([a-z]+))?\}/g)].map((m) => ({ ad: m[1]!, ...(m[2] ? { ek: m[2] } : {}) }));
}

/** Şemayı, tekrarları ve şablon yer tutucularını denetler. */
export function icerikDenetle(ham: unknown): DenetimSonucu {
  const p = IcerikSemasi.safeParse(ham);
  if (!p.success) {
    return { hatalar: p.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) };
  }
  const icerik = p.data;
  const hatalar: string[] = [];
  const tekrar = (alan: string, liste: readonly string[]) => {
    const gorulen = new Set<string>();
    for (const m of liste) {
      const a = anahtar(m);
      if (gorulen.has(a)) hatalar.push(`${alan}: tekrar eden metin "${m}"`);
      else gorulen.add(a);
    }
  };
  const sablon = (alan: string, metin: string, izinli: string, gerekli = "") => {
    if (/[—–]/.test(metin)) hatalar.push(`${alan}: uzun tire kullanma "${metin}"`);
    if (/[{}]/.test(metin.replace(/\{[a-z]+(?::[a-z]+)?\}/g, ""))) hatalar.push(`${alan}: bozuk yer tutucu "${metin}"`);
    const yerler = yerTutucular(metin);
    for (const y of yerler) {
      if (!izinli.includes(y.ad) || y.ad.length !== 1) hatalar.push(`${alan}: {${y.ad}} burada kullanılamaz "${metin}"`);
      if (y.ek && !(EKLER as readonly string[]).includes(y.ek)) hatalar.push(`${alan}: bilinmeyen ek "${y.ek}"`);
      if (y.ek && (y.ad === "e" || y.ad === "n")) hatalar.push(`${alan}: {${y.ad}} ek almaz "${metin}"`);
    }
    for (const g of gerekli) if (!yerler.some((y) => y.ad === g)) hatalar.push(`${alan}: {${g}} eksik "${metin}"`);
  };
  const izin = { kim: ["xpe", "x"], sirala: ["xyzp", "xyz"], herkes: ["xne", "x"] } as const;
  const idler = new Set<string>();
  icerik.duraklar.forEach((d, i) => {
    const yer = `duraklar.${i} (${d.id})`;
    if (idler.has(d.id)) hatalar.push(`${yer}: tekrar eden id`);
    idler.add(d.id);
    d.girisler.forEach((m, j) => sablon(`${yer}.girisler.${j}`, m, ""));
    d.sorular.forEach((s, j) => {
      sablon(`${yer}.sorular.${j}.soru`, s.soru, "");
      sablon(`${yer}.sorular.${j}.satir`, s.satir, izin[s.tur][0], izin[s.tur][1]);
    });
    const say = (t: string) => d.sorular.filter((s) => s.tur === t).length;
    if (say("kim") < 2 || say("sirala") < 1 || say("herkes") < 1) hatalar.push(`${yer}: en az 2 kim, 1 sırala, 1 herkes sorusu olmalı`);
    d.hamleler.forEach((h, j) => {
      sablon(`${yer}.hamleler.${j}.metin`, h.metin, "");
      sablon(`${yer}.hamleler.${j}.satir`, h.satir, h.kisi ? "xke" : "xe", h.kisi ? "xk" : "x");
    });
    if (!d.hamleler.some((h) => h.kisi)) hatalar.push(`${yer}: kişi seçilen bir hamle olmalı`);
  });
  tekrar("girişler", icerik.duraklar.flatMap((d) => d.girisler));
  tekrar("sorular", icerik.duraklar.flatMap((d) => d.sorular.map((s) => s.soru)));
  tekrar("soru satırları", icerik.duraklar.flatMap((d) => d.sorular.map((s) => s.satir)));
  tekrar("hamle satırları", icerik.duraklar.flatMap((d) => d.hamleler.map((h) => h.satir)));
  for (const a of ASAMALAR) if (!icerik.duraklar.some((d) => d.asama === a)) hatalar.push(`"${a}" aşamasında durak yok`);
  if (icerik.duraklar.filter((d) => d.asama === "varis").length < 3) hatalar.push("en az 3 varış durağı olmalı");
  tekrar("tanışma soruları", icerik.tanisma.sorular);
  tekrar("varsayılan eşyalar", icerik.tanisma.esyalar);
  tekrar("sarkiKelimeleri", icerik.sarkiKelimeleri);
  tekrar("sarkilar", icerik.sarkilar.map((s) => `${s.ad} / ${s.sanatci}`));
  if (new Set(icerik.emojiler).size !== icerik.emojiler.length) hatalar.push("tekrar eden emoji var");
  return hatalar.length ? { hatalar } : { icerik, hatalar };
}

export function icerikSayilari(i: Icerik): Record<string, number> {
  const d = i.duraklar;
  return {
    duraklar: d.length,
    sahneResimleri: new Set(d.map((x) => x.resim)).size,
    girisler: d.reduce((t, x) => t + x.girisler.length, 0),
    sorular: d.reduce((t, x) => t + x.sorular.length, 0),
    hamleler: d.reduce((t, x) => t + x.hamleler.length, 0),
    tanismaSorulari: i.tanisma.sorular.length,
    sarkiKelimeleri: i.sarkiKelimeleri.length,
    sarkilar: i.sarkilar.length,
  };
}

export interface HamIcerikDosyalari {
  duraklar: unknown;
  tanisma: unknown;
  sarkiKelimeleri: unknown;
  sarkilar: unknown;
  emojiler: unknown;
}

/** Dosyaları tek nesnede birleştirir; sunucu (node/yukleyici) ve telefondaki oda aynı birleştirmeyi kullanır. */
export function hamIcerikBirlestir(d: HamIcerikDosyalari): unknown {
  return { ...d };
}

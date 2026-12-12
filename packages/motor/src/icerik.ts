/**
 * İçerik şeması ve denetimi. Bütün metinler content/ klasöründe; kod metin üretmez.
 */
import { z } from "zod";
import { EKLER } from "./turkce";

const kisa = (en: number) => z.string().trim().min(1).max(en);

export const HEDEF_TURLERI = ["iyilikIki", "ittifak", "kazikAt", "kazikYe", "ucKisi", "temiz", "kursu", "karsilikli", "ihanet"] as const;
export type HedefTuru = (typeof HEDEF_TURLERI)[number];

export const TERS_KOSELER = ["pazarlik", "cifteKazik", "bayram", "yildiz", "kura", "ifsa", "intikam", "final"] as const;
export type TersKoseId = (typeof TERS_KOSELER)[number];

/** İstemcide çizimi olan sahne resimleri. Yeni bir yer eklemek için önce istemciye çizim eklenir. */
export const SAHNE_RESIMLERI = ["otobus", "yol", "mola", "benzinlik", "otel", "prova", "sahne", "yemek", "sehir", "doga", "kar", "pazar"] as const;
export type SahneResmi = (typeof SAHNE_RESIMLERI)[number];

const GENEL_TURLER = ["iyilik", "kazik", "ihanet", "ittifak", "dostluk", "karsilikliKazik", "kurtarildi", "yalnizOrtak"] as const;

export const SahneSemasi = z.object({
  yer: kisa(20),
  /** İstemcideki çizimin etiketi. */
  resim: z.enum(SAHNE_RESIMLERI),
  olay: kisa(80),
  iyilik: kisa(22),
  kazik: kisa(22),
  ortak: kisa(22),
  satirlar: z.object({
    iyilik: kisa(140),
    kazik: kisa(140),
    ihanet: kisa(140),
    ittifak: kisa(140),
  }),
});

const satirListesi = z.array(kisa(140)).min(3);

export const HikayeSemasi = z.object({
  seferler: z.array(kisa(120)).min(10),
  genel: z.object(Object.fromEntries(GENEL_TURLER.map((t) => [t, satirListesi])) as Record<(typeof GENEL_TURLER)[number], typeof satirListesi>),
  kursu: z.array(kisa(120)).min(6),
  kursuSonuc: z.object({ inandi: satirListesi, inanmadi: satirListesi }),
  ozel: z.array(kisa(120)).min(6),
  manset: z.array(kisa(120)).min(6),
  hedefler: z.object(Object.fromEntries(HEDEF_TURLERI.map((t) => [t, kisa(80)])) as Record<HedefTuru, ReturnType<typeof kisa>>),
  tersler: z.object(
    Object.fromEntries(TERS_KOSELER.map((t) => [t, z.object({ baslik: kisa(40), metin: kisa(120) })])) as Record<
      TersKoseId,
      z.ZodObject<{ baslik: ReturnType<typeof kisa>; metin: ReturnType<typeof kisa> }>
    >,
  ),
});

export const Sarki = z.object({
  ad: kisa(40),
  sanatci: kisa(40),
});

export const IcerikSemasi = z.object({
  sahneler: z.array(SahneSemasi).min(30),
  roller: z.array(z.object({ ad: kisa(26), huy: kisa(70) })).min(40),
  hikaye: HikayeSemasi,
  /** Şarkı Savaşı: içinde geçen bir şarkı dizesi söylenecek kelimeler. */
  sarkiKelimeleri: z.array(kisa(22)).min(60),
  /** Mırıldan: herkesin bildiği şarkılar. */
  sarkilar: z.array(Sarki).min(40),
  emojiler: z.array(z.string().min(1).max(8)).min(40),
});

export type Icerik = z.infer<typeof IcerikSemasi>;
export type Sahne = z.infer<typeof SahneSemasi>;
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
    }
    for (const g of gerekli) if (!yerler.some((y) => y.ad === g)) hatalar.push(`${alan}: {${g}} eksik "${metin}"`);
  };
  icerik.sahneler.forEach((s, i) => {
    sablon(`sahneler.${i}.olay`, s.olay, "");
    for (const [t, m] of Object.entries(s.satirlar)) sablon(`sahneler.${i}.${t}`, m, "ab", "ab");
  });
  tekrar("sahne olayları", icerik.sahneler.map((s) => s.olay));
  tekrar("sahne satırları", icerik.sahneler.flatMap((s) => Object.values(s.satirlar)));
  tekrar("roller", icerik.roller.map((r) => r.ad));
  const h = icerik.hikaye;
  for (const [t, liste] of Object.entries(h.genel)) {
    liste.forEach((m, i) => sablon(`genel.${t}.${i}`, m, t === "kurtarildi" ? "abc" : "ab", t === "kurtarildi" ? "abc" : "ab"));
    tekrar(`genel.${t}`, liste);
  }
  h.kursu.forEach((m, i) => sablon(`kursu.${i}`, m, "sb", "s"));
  for (const [t, liste] of Object.entries(h.kursuSonuc)) liste.forEach((m, i) => sablon(`kursuSonuc.${t}.${i}`, m, "sb", "s"));
  h.ozel.forEach((m, i) => sablon(`ozel.${i}`, m, "o", "o"));
  h.manset.forEach((m, i) => sablon(`manset.${i}`, m, "kmv"));
  for (const [t, m] of Object.entries(h.hedefler)) sablon(`hedefler.${t}`, m, "x");
  for (const [t, m] of Object.entries(h.tersler)) {
    sablon(`tersler.${t}.baslik`, m.baslik, "y");
    sablon(`tersler.${t}.metin`, m.metin, "y");
  }
  tekrar("seferler", h.seferler);
  tekrar("sarkiKelimeleri", icerik.sarkiKelimeleri);
  tekrar("sarkilar", icerik.sarkilar.map((s) => `${s.ad} / ${s.sanatci}`));
  if (new Set(icerik.emojiler).size !== icerik.emojiler.length) hatalar.push("tekrar eden emoji var");
  return hatalar.length ? { hatalar } : { icerik, hatalar };
}

export function icerikSayilari(i: Icerik): Record<string, number> {
  const h = i.hikaye;
  return {
    sahneler: i.sahneler.length,
    sahneResimleri: new Set(i.sahneler.map((s) => s.resim)).size,
    hikayeSatirlari: i.sahneler.length * 4 + Object.values(h.genel).reduce((t, l) => t + l.length, 0),
    roller: i.roller.length,
    seferler: h.seferler.length,
    kursu: h.kursu.length,
    sarkiKelimeleri: i.sarkiKelimeleri.length,
    sarkilar: i.sarkilar.length,
  };
}

export interface HamIcerikDosyalari {
  sahneler: unknown;
  roller: unknown;
  hikaye: unknown;
  sarkiKelimeleri: unknown;
  sarkilar: unknown;
  emojiler: unknown;
}

/** Dosyaları tek nesnede birleştirir; sunucu (node/yukleyici) ve telefondaki oda aynı birleştirmeyi kullanır. */
export function hamIcerikBirlestir(d: HamIcerikDosyalari): unknown {
  return { ...d };
}

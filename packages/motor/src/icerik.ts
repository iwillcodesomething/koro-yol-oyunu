/**
 * İçerik şeması ve denetimi. Bütün metinler content/ klasöründe; kod metin üretmez.
 */
import { z } from "zod";
import { EKLER } from "./turkce";

const kisa = (en: number) => z.string().trim().min(1).max(en);

/** İstemcide çizimi olan sahne resimleri. Yeni bir yer eklemek için önce istemciye çizim eklenir. */
export const SAHNE_RESIMLERI = [
  "otobus",
  "yol",
  "mola",
  "benzinlik",
  "otel",
  "prova",
  "sahne",
  "yemek",
  "sehir",
  "doga",
  "kar",
  "pazar",
  "otogar",
  "bagaj",
  "koridor",
  "arka-sira",
  "sofor",
  "priz",
  "otoyol",
  "koy-yolu",
  "tarla",
  "market",
  "mutfak",
  "kafeterya",
  "otopark",
  "kulis",
  "salon",
  "lobi",
  "telefon",
  "canli-yayin",
  "koro",
] as const;
export type SahneResmi = (typeof SAHNE_RESIMLERI)[number];

/**
 * Her çizimin ortamı: oyuncuya özel "an" satırları buna göre seçilir (kisilik.json, tip.anlar).
 * otobus: otobüsün içi; disari: yol, mola, doğa, şehir; sahne: prova, kulis, konser, otel.
 */
export const SAHNE_ORTAMI: Record<SahneResmi, "otobus" | "disari" | "sahne"> = {
  otobus: "otobus",
  yol: "disari",
  mola: "disari",
  benzinlik: "disari",
  otel: "sahne",
  prova: "sahne",
  sahne: "sahne",
  yemek: "disari",
  sehir: "disari",
  doga: "disari",
  kar: "disari",
  pazar: "disari",
  otogar: "disari",
  bagaj: "disari",
  koridor: "otobus",
  "arka-sira": "otobus",
  sofor: "otobus",
  priz: "otobus",
  otoyol: "disari",
  "koy-yolu": "disari",
  tarla: "disari",
  market: "disari",
  mutfak: "disari",
  kafeterya: "disari",
  otopark: "disari",
  kulis: "sahne",
  salon: "sahne",
  lobi: "sahne",
  telefon: "otobus",
  "canli-yayin": "otobus",
  koro: "otobus",
};

/** Hikâyenin bölümleri: açılış ilk sahne, doruk son sahne, yol aradakiler. */
export const BOLUMLER = ["acilis", "yol", "doruk"] as const;
/**
 * Seçim türleri.
 * grup: herkes oy verir, çoğunluk hikâyeyi dallandırır.
 * kahraman: o anki kahraman tek başına seçer, ötekiler onun ne seçeceğini tahmin eder.
 * kim: herkes adaylardan birini seçer; seçilen hikâyenin yeni kahramanı olur.
 */
export const SECIM_TURLERI = ["grup", "kahraman", "kim"] as const;

const bayrakAdi = z.string().regex(/^[a-z][a-z0-9-]*$/);

export const KosulSemasi = z.object({
  /** Bu bayrakların hepsi açık olmalı. */
  var: z.array(bayrakAdi).optional(),
  /** Bu bayrakların hiçbiri açık olmamalı. */
  yok: z.array(bayrakAdi).optional(),
});

export const SecenekSemasi = z.object({
  /** Düğme yazısı. */
  metin: kisa(30),
  /** Seçim sonucunda hikâyeye giren satır. */
  sonuc: kisa(200),
  /** Açılan bayraklar. */
  bayrak: z.array(bayrakAdi).optional(),
  /** Kapanan bayraklar. */
  sil: z.array(bayrakAdi).optional(),
  /** Hemen ardından gelecek "devam" sahnesinin id'si. */
  sonraki: z.string().optional(),
});

export const SecimSemasi = z.discriminatedUnion("tur", [
  z.object({ tur: z.literal("grup"), soru: kisa(64), secenekler: z.array(SecenekSemasi).min(2).max(3) }),
  z.object({ tur: z.literal("kahraman"), soru: kisa(64), secenekler: z.array(SecenekSemasi).min(2).max(3) }),
  z.object({
    tur: z.literal("kim"),
    soru: kisa(64),
    /** Seçilen kişiyle hikâyeye giren satır; {x} seçilen. */
    sonuc: kisa(200),
    bayrak: z.array(bayrakAdi).optional(),
  }),
]);

export const SahneSemasi = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  bolum: z.enum(BOLUMLER),
  /** true ise yalnızca bir seçeneğin "sonraki"siyle gelinir. */
  devam: z.boolean().optional(),
  yer: kisa(24),
  resim: z.enum(SAHNE_RESIMLERI),
  kosul: KosulSemasi.optional(),
  /** Sahneyi açan anlatım; oyun bunlardan birini seçer. */
  anlatim: z.array(kisa(220)).min(2),
  secim: SecimSemasi,
});

export const SonSemasi = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  baslik: kisa(40),
  kosul: KosulSemasi.optional(),
  satirlar: z.array(kisa(200)).min(2).max(3),
});

export const DiziSemasi = z.object({
  /** Kullanılan her bayrak burada açıklanır. */
  bayraklar: z.record(bayrakAdi, kisa(120)),
  sahneler: z.array(SahneSemasi).min(40),
  sonlar: z.array(SonSemasi).min(8),
});

// ---------- Kişilik testi ----------

/** Kişilik eksenleri. Her soru seçeneği bunlardan bir üçüne -2..2 ekler. */
export const EKSENLER = ["atilgan", "sosyal", "duzenli", "sakaci", "duygusal", "lider"] as const;
export type Eksen = (typeof EKSENLER)[number];

const eksenDegeri = z.number().int().min(-2).max(2);
const dilekAdi = z.string().regex(/^!?[a-z][a-z0-9-]*$/);

export const KisilikSemasi = z.object({
  eksenler: z.object(Object.fromEntries(EKSENLER.map((e) => [e, z.object({ arti: kisa(20), eksi: kisa(20) })])) as Record<Eksen, z.ZodObject<{ arti: z.ZodString; eksi: z.ZodString }>>),
  sorular: z
    .array(
      z.object({
        id: z.string().regex(/^s[0-9]{2}$/),
        soru: kisa(90),
        secenekler: z
          .array(z.object({ metin: kisa(48), etki: z.partialRecord(z.enum(EKSENLER), eksenDegeri) }))
          .min(3)
          .max(4),
      }),
    )
    .min(12),
  tipler: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z][a-z-]*$/),
        ad: kisa(22),
        ozet: kisa(140),
        eksen: z.record(z.enum(EKSENLER), eksenDegeri),
        /** Bayrak (olsun) ya da !bayrak (olmasın). */
        dilekler: z.array(dilekAdi).min(3),
        /** Oyuncunun telefonunda, sahnenin ortamına göre: o an ne yaptığı. {r} başka bir oyuncu. */
        anlar: z.object({ otobus: z.array(kisa(140)).min(3), disari: z.array(kisa(140)).min(3), sahne: z.array(kisa(140)).min(3) }),
        kapanis: z.array(kisa(160)).min(2),
      }),
    )
    .min(6),
  /** Bayrak başına gizli dilek cümlesi: olsun (var) ya da olmasın (yok). */
  dilekler: z.record(z.string(), z.object({ var: kisa(90), yok: kisa(90) })),
  dilekSonu: z.object({ oldu: z.array(kisa(100)).min(2), olmadi: z.array(kisa(100)).min(2) }),
});

// ---------- Koronun gönderme defteri şablonları ----------

const koroSahnesi = z.object({ tur: z.enum(["soz", "ani"]), anlatim: kisa(260), soru: kisa(90), sonuc: kisa(260) });

export const KoroSemasi = z.object({
  /** {a} sözün sahibi, {m} söz. */
  soz: z.array(kisa(220)).min(4),
  sozHerkes: z.array(kisa(220)).min(4),
  /** {m} bir huy cümlesi, şablonun sonunda. */
  huy: z.array(kisa(220)).min(4),
  /** {m} bir anı cümlesi, şablonun sonunda. */
  ani: z.array(kisa(220)).min(4),
  koroSahnesi: z.array(koroSahnesi).min(2),
});

export const Sarki = z.object({
  ad: kisa(40),
  sanatci: kisa(40),
});

export const IcerikSemasi = z.object({
  dizi: DiziSemasi,
  kisilik: KisilikSemasi,
  koro: KoroSemasi,
  /** Şarkı Savaşı: içinde geçen bir şarkı dizesi söylenecek kelimeler. */
  sarkiKelimeleri: z.array(kisa(22)).min(60),
  /** Mırıldan: herkesin bildiği şarkılar. */
  sarkilar: z.array(Sarki).min(40),
  emojiler: z.array(z.string().min(1).max(8)).min(40),
});

export type Icerik = z.infer<typeof IcerikSemasi>;
export type Dizi = z.infer<typeof DiziSemasi>;
export type Kisilik = z.infer<typeof KisilikSemasi>;
export type YolTipi = Kisilik["tipler"][number];
export type Koro = z.infer<typeof KoroSemasi>;
export type Sahne = z.infer<typeof SahneSemasi>;
export type Secenek = z.infer<typeof SecenekSemasi>;
export type Son = z.infer<typeof SonSemasi>;
export type Kosul = z.infer<typeof KosulSemasi>;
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
      if (y.ek && (y.ad === "e" || y.ad === "n" || y.ad === "m" || y.ad === "a")) hatalar.push(`${alan}: {${y.ad}} ek almaz "${metin}"`);
    }
    for (const g of gerekli) if (!yerler.some((y) => y.ad === g)) hatalar.push(`${alan}: {${g}} eksik "${metin}"`);
  };
  diziDenetle(icerik.dizi, sablon, tekrar, hatalar);
  kisilikDenetle(icerik, sablon, tekrar, hatalar);
  tekrar("sarkiKelimeleri", icerik.sarkiKelimeleri);
  tekrar("sarkilar", icerik.sarkilar.map((s) => `${s.ad} / ${s.sanatci}`));
  if (new Set(icerik.emojiler).size !== icerik.emojiler.length) hatalar.push("tekrar eden emoji var");
  return hatalar.length ? { hatalar } : { icerik, hatalar };
}

export function icerikSayilari(i: Icerik): Record<string, number> {
  const s = i.dizi.sahneler;
  return {
    sahneler: s.length,
    devamSahneleri: s.filter((x) => x.devam).length,
    sahneResimleri: new Set(s.map((x) => x.resim)).size,
    anlatimlar: s.reduce((t, x) => t + x.anlatim.length, 0),
    secenekler: s.reduce((t, x) => t + (x.secim.tur === "kim" ? 1 : x.secim.secenekler.length), 0),
    sonlar: i.dizi.sonlar.length,
    bayraklar: Object.keys(i.dizi.bayraklar).length,
    sarkiKelimeleri: i.sarkiKelimeleri.length,
    sarkilar: i.sarkilar.length,
  };
}

export interface HamIcerikDosyalari {
  dizi: unknown;
  kisilik: unknown;
  koro: unknown;
  sarkiKelimeleri: unknown;
  sarkilar: unknown;
  emojiler: unknown;
}

/** Dosyaları tek nesnede birleştirir; sunucu (node/yukleyici) ve telefondaki oda aynı birleştirmeyi kullanır. */
export function hamIcerikBirlestir(d: HamIcerikDosyalari): unknown {
  return { ...d };
}

type SablonDenetle = (alan: string, metin: string, izinli: string, gerekli?: string) => void;

/**
 * Dizinin kendi tutarlılığı: bayraklar tanımlı ve hem açılıyor hem kullanılıyor mu,
 * devam sahnelerine bir yerden geliniyor mu, her bölümde yeterli sahne var mı.
 */
function diziDenetle(d: Dizi, sablon: SablonDenetle, tekrar: (alan: string, liste: readonly string[]) => void, hatalar: string[]): void {
  const idler = new Map<string, Sahne>();
  const tanimli = new Set(Object.keys(d.bayraklar));
  const acilan = new Set<string>();
  const sorulan = new Set<string>();
  const gidilen = new Set<string>();
  const bayrakBak = (alan: string, liste: readonly string[] | undefined, hedef?: Set<string>) => {
    for (const b of liste ?? []) {
      if (!tanimli.has(b)) hatalar.push(`${alan}: "${b}" bayrağı bayraklar listesinde yok`);
      hedef?.add(b);
    }
  };
  for (const s of d.sahneler) {
    if (idler.has(s.id)) hatalar.push(`sahne ${s.id}: tekrar eden id`);
    idler.set(s.id, s);
  }
  for (const s of d.sahneler) {
    const yer = `sahne ${s.id}`;
    s.anlatim.forEach((m, j) => sablon(`${yer}.anlatim.${j}`, m, "krs"));
    bayrakBak(`${yer}.kosul`, s.kosul?.var, sorulan);
    bayrakBak(`${yer}.kosul`, s.kosul?.yok, sorulan);
    sablon(`${yer}.soru`, s.secim.soru, s.secim.tur === "kahraman" ? "k" : "");
    if (s.secim.tur === "kim") {
      sablon(`${yer}.sonuc`, s.secim.sonuc, "xkrsn", "x");
      bayrakBak(`${yer}.bayrak`, s.secim.bayrak, acilan);
      continue;
    }
    if (s.secim.tur === "kahraman" && !`${s.secim.soru} ${s.anlatim.join(" ")}`.includes("{k")) {
      hatalar.push(`${yer}: kahraman seçiminde soru ya da anlatım {k} içermeli`);
    }
    s.secim.secenekler.forEach((c, j) => {
      sablon(`${yer}.secenekler.${j}.metin`, c.metin, "");
      sablon(`${yer}.secenekler.${j}.sonuc`, c.sonuc, "krsyn");
      bayrakBak(`${yer}.secenekler.${j}.bayrak`, c.bayrak, acilan);
      bayrakBak(`${yer}.secenekler.${j}.sil`, c.sil);
      if (c.sonraki) {
        const h = idler.get(c.sonraki);
        if (!h) hatalar.push(`${yer}.secenekler.${j}: "${c.sonraki}" diye sahne yok`);
        else if (!h.devam) hatalar.push(`${yer}.secenekler.${j}: "${c.sonraki}" devam sahnesi değil`);
        else if (h.bolum === "acilis") hatalar.push(`${yer}.secenekler.${j}: devam sahnesi açılış olamaz`);
        gidilen.add(c.sonraki);
      }
    });
    tekrar(`${yer} seçenekleri`, s.secim.secenekler.map((c) => c.metin));
  }
  for (const s of d.sahneler) if (s.devam && !gidilen.has(s.id)) hatalar.push(`sahne ${s.id}: devam sahnesine hiçbir seçenek gitmiyor`);
  d.sonlar.forEach((son, i) => {
    const yer = `son ${son.id}`;
    bayrakBak(`${yer}.kosul`, son.kosul?.var, sorulan);
    bayrakBak(`${yer}.kosul`, son.kosul?.yok, sorulan);
    son.satirlar.forEach((m, j) => sablon(`${yer}.satirlar.${j}`, m, "krs"));
    if (d.sonlar.findIndex((x) => x.id === son.id) !== i) hatalar.push(`${yer}: tekrar eden id`);
  });
  if (!d.sonlar.some((s) => !s.kosul?.var?.length)) hatalar.push("koşulsuz (her duruma uyan) en az bir son olmalı");
  for (const b of sorulan) if (!acilan.has(b)) hatalar.push(`"${b}" bayrağı soruluyor ama hiçbir seçenek açmıyor`);
  for (const b of tanimli) if (!sorulan.has(b)) hatalar.push(`"${b}" bayrağı açılıyor ama hiçbir sahne ya da son ona bakmıyor`);
  const bolumSay = (b: string) => d.sahneler.filter((s) => s.bolum === b && !s.devam && !s.kosul?.var?.length).length;
  if (bolumSay("acilis") < 4) hatalar.push("koşulsuz en az 4 açılış sahnesi olmalı");
  if (bolumSay("yol") < 20) hatalar.push("koşulsuz en az 20 yol sahnesi olmalı");
  if (bolumSay("doruk") < 4) hatalar.push("koşulsuz en az 4 doruk sahnesi olmalı");
  for (const t of SECIM_TURLERI) if (d.sahneler.filter((s) => s.secim.tur === t).length < 8) hatalar.push(`en az 8 "${t}" seçimli sahne olmalı`);
  tekrar("anlatımlar", d.sahneler.flatMap((s) => s.anlatim));
  tekrar("sonuç satırları", d.sahneler.flatMap((s) => (s.secim.tur === "kim" ? [s.secim.sonuc] : s.secim.secenekler.map((c) => c.sonuc))));
  tekrar("son satırları", d.sonlar.flatMap((s) => s.satirlar));
}

/** Kişilik testi ve koro şablonları: tipler ayırt edilebilir mi, her bayrağın dileği var mı, şablonlar doğru mu. */
function kisilikDenetle(i: Icerik, sablon: SablonDenetle, tekrar: (alan: string, liste: readonly string[]) => void, hatalar: string[]): void {
  const k = i.kisilik;
  const bayraklar = new Set(Object.keys(i.dizi.bayraklar));
  for (const b of bayraklar) if (!k.dilekler[b]) hatalar.push(`kisilik.dilekler: "${b}" bayrağının dileği yok`);
  for (const b of Object.keys(k.dilekler)) if (!bayraklar.has(b)) hatalar.push(`kisilik.dilekler: "${b}" diye bayrak yok`);
  const idler = new Set<string>();
  for (const t of k.tipler) {
    if (idler.has(t.id)) hatalar.push(`tip ${t.id}: tekrar eden id`);
    idler.add(t.id);
    for (const e of EKSENLER) if (t.eksen[e] === undefined) hatalar.push(`tip ${t.id}: "${e}" ekseni eksik`);
    for (const d of t.dilekler) if (!bayraklar.has(d.replace(/^!/, ""))) hatalar.push(`tip ${t.id}: "${d}" diye bayrak yok`);
    for (const [ortam, satirlar] of Object.entries(t.anlar)) satirlar.forEach((m, j) => sablon(`tip ${t.id}.anlar.${ortam}.${j}`, m, "r"));
    t.kapanis.forEach((m, j) => sablon(`tip ${t.id}.kapanis.${j}`, m, "r"));
  }
  tekrar("tip adları", k.tipler.map((t) => t.ad));
  tekrar("an satırları", k.tipler.flatMap((t) => [...t.anlar.otobus, ...t.anlar.disari, ...t.anlar.sahne]));
  const soruIdleri = new Set<string>();
  for (const q of k.sorular) {
    if (soruIdleri.has(q.id)) hatalar.push(`soru ${q.id}: tekrar eden id`);
    soruIdleri.add(q.id);
    q.secenekler.forEach((c, j) => {
      if (!Object.values(c.etki).some((x) => x)) hatalar.push(`soru ${q.id}.${j}: etkisi yok`);
    });
  }
  const ko = i.koro;
  ko.soz.forEach((m, j) => sablon(`koro.soz.${j}`, m, "amkrs", "am"));
  ko.sozHerkes.forEach((m, j) => sablon(`koro.sozHerkes.${j}`, m, "mkrs", "m"));
  for (const tur of ["huy", "ani"] as const) {
    ko[tur].forEach((m, j) => {
      sablon(`koro.${tur}.${j}`, m, "mkrs", "m");
      if (!m.trimEnd().endsWith("{m}")) hatalar.push(`koro.${tur}.${j}: {m} şablonun sonunda olmalı`);
    });
  }
  ko.koroSahnesi.forEach((s, j) => {
    sablon(`koro.koroSahnesi.${j}.anlatim`, s.anlatim, "mkrs");
    sablon(`koro.koroSahnesi.${j}.soru`, s.soru, "m");
    sablon(`koro.koroSahnesi.${j}.sonuc`, s.sonuc, "xmkrs", "x");
  });
}

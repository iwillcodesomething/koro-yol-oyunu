/**
 * Hain Kim kuralları: masa kurma, kelime ve hain seçimi, oy sayımı ve puan.
 * Saf fonksiyonlar; zamanlayıcı ve bağlantı işleri packages/oda içinde.
 */
import type { HainMasaSonucu } from "@yol/protokol";
import type { Icerik } from "./icerik";
import { Rng } from "./rng";

export const HAIN_PUAN = {
  /** Köylü: bir haine oy verdi. */
  dogruOy: 100,
  /** Hain: yakalanmadı. */
  kacanHain: 250,
  /** Hain: yakalandı ama kelimeyi bildi. */
  tahmin: 150,
} as const;

/** Grubun kendi eklediği kelimelerin kategori adı. */
export const OZEL_KATEGORI = "Bizim kelimeler";
/** Yakalanan haine gösterilen seçenek sayısı. */
export const TAHMIN_SECENEGI = 6;

export interface OzelKelime {
  kelime: string;
  ekleyen: string;
}

export interface HainMasaPlani {
  /** İpucu sırası. */
  sira: string[];
  kelime: string;
  kategori: string;
  /** Tahmin seçenekleri (doğru kelime dahil, karışık). */
  secenekler: string[];
  hainler: string[];
}

/** Masadaki kişi sayısına göre hain sayısı. */
export function hainSayisi(kisi: number): number {
  if (kisi <= 6) return 1;
  if (kisi <= 11) return 2;
  return 3;
}

/** Gruplardan masa kurar: 3 kişiden az masa kalmaz, küçük masa en küçük komşusuna katılır. */
export function masalariKur(gruplar: readonly (readonly string[])[]): string[][] {
  const masalar = gruplar.filter((g) => g.length > 0).map((g) => [...g]);
  for (;;) {
    if (masalar.length <= 1) return masalar;
    const sirali = [...masalar].sort((a, b) => a.length - b.length);
    const kucuk = sirali[0] as string[];
    if (kucuk.length >= 3) return masalar;
    const hedef = sirali[1] as string[];
    hedef.push(...kucuk);
    masalar.splice(masalar.indexOf(kucuk), 1);
  }
}

/** Kelime havuzundan, yakın zamanda çıkmamış olanları öne alarak seçer. */
function tazeSec(rng: Rng, dizi: readonly string[], kullanilan: ReadonlySet<string>): string {
  const taze = dizi.filter((k) => !kullanilan.has(k));
  return rng.sec(taze.length ? taze : dizi);
}

function seceneklerKur(rng: Rng, kelime: string, havuz: readonly string[]): string[] {
  const digerleri = rng.ornekle(havuz.filter((k) => k !== kelime), TAHMIN_SECENEGI - 1);
  return rng.karistir([kelime, ...digerleri]);
}

/**
 * Bir elin masa planları. Her masa ayrı kelime alır: masalar otobüste yan yana, birbirinin
 * ipucunu duyar. Grubun kendi kelimeleri (en az 6 varsa) yaklaşık her üç masadan birinde çıkar;
 * kelimeyi ekleyen o masada hain olamaz (kelimeyi bilir). Bu oyunda hain olmuş kişiler, yeterince
 * aday varken yeniden hain seçilmez.
 */
export function hainEliKur(
  rng: Rng,
  masalar: readonly (readonly string[])[],
  icerik: Icerik,
  ozel: readonly OzelKelime[],
  kullanilan: ReadonlySet<string>,
  oncekiHainler: ReadonlySet<string> = new Set(),
): HainMasaPlani[] {
  const kullanilanKategoriler = new Set<string>();
  const buElde = new Set<string>();
  return masalar.map((masa, i) => {
    const r = rng.catal(`masa${i}`);
    const ozelHavuz = ozel.filter((o) => !buElde.has(o.kelime));
    let kelime: string;
    let kategori: string;
    let secenekler: string[];
    let ekleyen: string | undefined;
    if (ozelHavuz.length >= TAHMIN_SECENEGI && r.zar(0.35)) {
      const taze = ozelHavuz.filter((o) => !kullanilan.has(o.kelime));
      const secilen = r.sec(taze.length ? taze : ozelHavuz);
      kelime = secilen.kelime;
      ekleyen = secilen.ekleyen;
      kategori = OZEL_KATEGORI;
      secenekler = seceneklerKur(r, kelime, ozel.map((o) => o.kelime));
    } else {
      const adaylar = icerik.kategoriler.filter((k) => !kullanilanKategoriler.has(k.kategori));
      const kat = r.sec(adaylar.length ? adaylar : icerik.kategoriler);
      kullanilanKategoriler.add(kat.kategori);
      kelime = tazeSec(r, kat.kelimeler.filter((k) => !buElde.has(k)), kullanilan);
      kategori = kat.kategori;
      secenekler = seceneklerKur(r, kelime, kat.kelimeler);
    }
    buElde.add(kelime);
    const adaylar = masa.filter((id) => id !== ekleyen);
    // Aynı kişi üst üste hain olmasın: bu oyunda henüz hain olmamışlar önce.
    const sayi = hainSayisi(masa.length);
    const tazeler = adaylar.filter((id) => !oncekiHainler.has(id));
    const hainler = r.ornekle(tazeler.length >= sayi ? tazeler : adaylar.length ? adaylar : masa, sayi);
    return { sira: r.karistir(masa), kelime, kategori, secenekler, hainler };
  });
}

export interface HainSayimi {
  oylar: Record<string, number>;
  yakalananlar: string[];
  suclananlar: string[];
}

/**
 * Oyları sayar. Hain sayısı kadar en çok oy alan "suçlanır" (sınırdaki eşitler de dahil).
 * Hiç oy yoksa kimse suçlanmaz. Oylar o kadar dağılmışsa ki hain sayısının iki katından fazla kişi
 * suçlanacaksa, masa karar verememiştir: kimse suçlanmaz, hain kaçar.
 */
export function hainOylariniSay(plan: HainMasaPlani, oylar: Readonly<Record<string, string>>): HainSayimi {
  const sayim: Record<string, number> = Object.fromEntries(plan.sira.map((id) => [id, 0]));
  for (const [veren, hedef] of Object.entries(oylar)) {
    if (plan.sira.includes(veren) && hedef in sayim && hedef !== veren) sayim[hedef] = (sayim[hedef] ?? 0) + 1;
  }
  const sirali = Object.values(sayim).filter((n) => n > 0).sort((a, b) => b - a);
  const esik = sirali[Math.min(plan.hainler.length, sirali.length) - 1];
  let suclanan = esik === undefined ? [] : plan.sira.filter((id) => (sayim[id] ?? 0) >= esik);
  if (suclanan.length > plan.hainler.length * 2) suclanan = [];
  return {
    oylar: sayim,
    yakalananlar: suclanan.filter((id) => plan.hainler.includes(id)),
    suclananlar: suclanan.filter((id) => !plan.hainler.includes(id)),
  };
}

/** Elin sonucu ve puanları. `tahminler`: yakalanan hain → seçtiği kelime. */
export function hainPuanla(
  masa: number,
  plan: HainMasaPlani,
  sayim: HainSayimi,
  oylar: Readonly<Record<string, string>>,
  tahminler: Readonly<Record<string, string>>,
  ikiKat: boolean,
): { sonuc: HainMasaSonucu; puanlar: Record<string, number> } {
  const kat = ikiKat ? 2 : 1;
  const puanlar: Record<string, number> = Object.fromEntries(plan.sira.map((id) => [id, 0]));
  const ekle = (id: string, p: number) => (puanlar[id] = (puanlar[id] ?? 0) + p * kat);
  for (const id of plan.sira) {
    if (plan.hainler.includes(id)) continue;
    const hedef = oylar[id];
    if (hedef && plan.hainler.includes(hedef)) ekle(id, HAIN_PUAN.dogruOy);
  }
  const tahminSonucu: HainMasaSonucu["tahminler"] = {};
  for (const h of plan.hainler) {
    if (!sayim.yakalananlar.includes(h)) {
      ekle(h, HAIN_PUAN.kacanHain);
      continue;
    }
    const secim = tahminler[h];
    const dogru = secim !== undefined && secim === plan.kelime;
    if (dogru) ekle(h, HAIN_PUAN.tahmin);
    tahminSonucu[h] = secim === undefined ? { dogru } : { secim, dogru };
  }
  return {
    sonuc: {
      masa,
      kelime: plan.kelime,
      kategori: plan.kategori,
      hainler: plan.hainler,
      yakalananlar: sayim.yakalananlar,
      suclananlar: sayim.suclananlar,
      oylar: sayim.oylar,
      tahminler: tahminSonucu,
    },
    puanlar,
  };
}

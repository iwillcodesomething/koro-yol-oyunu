/**
 * Tracery benzeri, kütüphanesiz gramer motoru.
 *
 *   #havuz#        → havuzdan rastgele bir öğe (öğe de şablon olabilir, iç içe genişler)
 *   #havuz.e#      → seçilen öğeye ek uygular (e, i, in, de, den, le, buyuk)
 *   {degisken}     → bağlamdaki değişken (oyuncu adı vb.)
 *   {degisken.e}   → değişkene ek uygular; özel adlara kesme işareti konur
 *
 * Birden çok ek zincirlenebilir: {hedef.in.buyuk}
 */
import type { Rng } from "./rng";
import { buyukBaslat, ekle, ekMi } from "./turkce";

export type Havuzlar = Readonly<Record<string, readonly string[]>>;

export interface Degisken {
  metin: string;
  /** Özel ad mı (kesme işareti alır)? */
  ozelAd: boolean;
}

export interface GramerBaglami {
  havuzlar: Havuzlar;
  degiskenler: Readonly<Record<string, Degisken>>;
  rng: Rng;
}

export const SIMGE_DESENI = /#([a-zA-Z0-9_çğıöşüÇĞİÖŞÜ-]+)((?:\.[a-z]+)*)#|\{([a-zA-Z0-9_çğıöşüÇĞİÖŞÜ]+)((?:\.[a-z]+)*)\}/g;

const AZAMI_DERINLIK = 8;

function ekleriUygula(metin: string, ekZinciri: string, ozelAd: boolean): string {
  if (!ekZinciri) return metin;
  let sonuc = metin;
  for (const ek of ekZinciri.split(".").filter(Boolean)) {
    if (!ekMi(ek)) throw new Error(`Bilinmeyen ek: .${ek}`);
    sonuc = ekle(sonuc, ek, ozelAd);
  }
  return sonuc;
}

/**
 * Bir şablonu genişletir. Aynı genişletme içinde bir havuzdan, mümkünse daha önce seçilmemiş öğe seçilir.
 */
export function genislet(sablon: string, baglam: GramerBaglami): string {
  const kullanilan = new Map<string, Set<number>>();

  const havuzdanSec = (ad: string): string => {
    const havuz = baglam.havuzlar[ad];
    if (!havuz || havuz.length === 0) throw new Error(`Bilinmeyen ya da boş havuz: #${ad}#`);
    const secilmis = kullanilan.get(ad) ?? new Set<number>();
    kullanilan.set(ad, secilmis);
    const bos = havuz.map((_, i) => i).filter((i) => !secilmis.has(i));
    const aday = bos.length > 0 ? bos : havuz.map((_, i) => i);
    const indeks = baglam.rng.sec(aday);
    secilmis.add(indeks);
    return havuz[indeks] as string;
  };

  const ic = (metin: string, derinlik: number): string => {
    if (derinlik > AZAMI_DERINLIK) throw new Error("Gramer çok derin: döngüsel havuz olabilir");
    return metin.replace(SIMGE_DESENI, (_eslesme, havuzAdi?: string, havuzEk?: string, degAdi?: string, degEk?: string) => {
      if (havuzAdi) {
        const secilen = ic(havuzdanSec(havuzAdi), derinlik + 1);
        return ekleriUygula(secilen, havuzEk ?? "", false);
      }
      const ad = degAdi as string;
      const deg = baglam.degiskenler[ad];
      if (!deg) throw new Error(`Bilinmeyen değişken: {${ad}}`);
      return ekleriUygula(deg.metin, degEk ?? "", deg.ozelAd);
    });
  };

  return cumleDuzelt(ic(sablon, 0));
}

/** Fazla boşlukları siler, cümleyi büyük harfle başlatır. */
export function cumleDuzelt(metin: string): string {
  return buyukBaslat(metin.replace(/\s+/g, " ").replace(/\s+([.,!?;:])/g, "$1").trim());
}

export interface SimgeRaporu {
  havuzlar: { ad: string; ekler: string[] }[];
  degiskenler: { ad: string; ekler: string[] }[];
}

/** Bir şablondaki tüm simgeleri listeler (doğrulama için). */
export function simgeleriBul(sablon: string): SimgeRaporu {
  const rapor: SimgeRaporu = { havuzlar: [], degiskenler: [] };
  for (const m of sablon.matchAll(SIMGE_DESENI)) {
    const ekler = (m[2] ?? m[4] ?? "").split(".").filter(Boolean);
    if (m[1]) rapor.havuzlar.push({ ad: m[1], ekler });
    else if (m[3]) rapor.degiskenler.push({ ad: m[3], ekler });
  }
  return rapor;
}

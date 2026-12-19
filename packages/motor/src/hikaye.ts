/**
 * Yol Hikâyesi kuralları: Netflix'in etkileşimli dizileri gibi dallanan, bütün otobüsün birlikte oynadığı hikâye.
 * Saf fonksiyonlar; akış packages/oda içinde.
 *
 * Her sahnede bir karar var:
 * - grup: herkes oy verir, çoğunluk kazanır.
 * - kahraman: o anki kahraman gizlice seçer, ötekiler onun seçimini tahmin eder.
 * - kim: herkes birini seçer, en çok oy alan yeni kahraman olur.
 * Seçenekler bayrak açar ya da kapatır; sonraki sahneler ve son bu bayraklara göre gelir.
 */
import type { Dizi, Kosul, Sahne, Son } from "./icerik";
import { sahneDilegeDokunur } from "./kisilik";
import type { Rng } from "./rng";
import { ekle, ekMi } from "./turkce";

export type SecimTuru = Sahne["secim"]["tur"];
export type Bolum = Sahne["bolum"];

export const HIKAYE_PUAN = {
  /** Grup kararında çoğunlukla aynı seçen. */
  cogunluk: 50,
  /** Kahramanın seçimini doğru tahmin eden. */
  dogru: 100,
  /** Kahramana, onu bilemeyen her kişi için. */
  kahramanBasina: 20,
  kahramanEnCok: 200,
  /** Kim kararında seçilen kişiye oy veren. */
  kimOy: 50,
  /** Kim kararında seçilen kişi. */
  secilen: 100,
} as const;

/** Kim kararında ekranda gösterilen aday sayısı. */
export const ADAY_SAYISI = 6;

/**
 * Şablonu doldurur: {k} → "Ayşe", {k:e} → "Ayşe'ye", {r:in} → "Can'ın".
 * {n} (sayı) ek almaz. Bilinmeyen yer tutucu "biri" olur.
 */
export function doldur(sablon: string, adlar: Readonly<Record<string, string>>): string {
  return sablon.replace(/\{([a-z]+)(?::([a-z]+))?\}/g, (_, ad: string, ek?: string) => {
    const deger = adlar[ad] ?? "biri";
    return ek && ekMi(ek) ? ekle(deger, ek, true) : deger;
  });
}

export function kosulTutar(kosul: Kosul | undefined, bayraklar: ReadonlySet<string>): boolean {
  if (!kosul) return true;
  return (kosul.var ?? []).every((b) => bayraklar.has(b)) && !(kosul.yok ?? []).some((b) => bayraklar.has(b));
}

/** Sahnenin hangi bölümden geleceği: ilk sahne açılış, son sahne doruk. */
export function bolumu(adim: number, toplam: number): Bolum {
  if (adim === 0) return "acilis";
  return adim === toplam - 1 ? "doruk" : "yol";
}

/**
 * Bu adımda hangi tür karar tercih edilir. Üst üste aynı tür gelmesin, en geç üç sahnede bir "kim" olsun
 * (kahraman değişsin, herkes birine oy versin).
 */
export function turTercihi(gecmis: readonly SecimTuru[]): SecimTuru | undefined {
  const son = gecmis[gecmis.length - 1];
  if (gecmis.length >= 2 && !gecmis.slice(-2).includes("kim")) return "kim";
  if (son === "kahraman") return "grup";
  if (son === "kim") return "kahraman";
  return undefined;
}

export interface SahneSecimi {
  bolum: Bolum;
  bayraklar: ReadonlySet<string>;
  /** Bu oyunda gelmiş sahneler: tekrar gelmez. */
  kullanilan: ReadonlySet<string>;
  /** Önceki oyunlarda gelmiş sahneler: mümkünse gelmez. */
  eskiler?: ReadonlySet<string>;
  gecmis: readonly SecimTuru[];
  /** Oyuncuların gizli dileklerindeki bayraklar: bunlara dokunan sahneler öne çıkar, dileklerin şansı olsun. */
  dilekBayraklari?: ReadonlySet<string>;
  /** Bu oyunda gelmiş çizimler: aynı çizim üst üste gelmesin. */
  resimler?: readonly string[];
  /**
   * Son yol adımı: sıradaki sahne doruk olduğu için bir yol devam sahnesi oynanamaz.
   * Devamı olan sahneler (başka seçenek varsa) seçilmez, verilen karar boşa düşmesin.
   */
  devamsiz?: boolean;
}

/**
 * Sıradaki sahneyi seçer. Açık bayraklara bağlanan sahneler (verilen kararın geri dönüşü) ve tercih edilen tür öne çıkar.
 * Uygun sahne kalmazsa koşullar gevşer; dizi denetimi her bölümde yeterli kosulsuz sahne olduğunu garanti eder.
 */
export function sahneSec(rng: Rng, dizi: Dizi, s: SahneSecimi): Sahne {
  const tercih = turTercihi(s.gecmis);
  const bolumde = dizi.sahneler.filter((x) => x.bolum === s.bolum && !x.devam);
  const uygun = bolumde.filter((x) => !s.kullanilan.has(x.id) && kosulTutar(x.kosul, s.bayraklar));
  const taze = uygun.filter((x) => !s.eskiler?.has(x.id));
  const havuz = taze.length ? taze : uygun.length ? uygun : bolumde.filter((x) => !s.kullanilan.has(x.id));
  const tum = havuz.length ? havuz : bolumde;
  const devamsizlar = s.devamsiz ? tum.filter((x) => x.secim.tur === "kim" || !x.secim.secenekler.some((c) => c.sonraki)) : [];
  const son = devamsizlar.length ? devamsizlar : tum;
  return rng.agirlikliSec(son, (x) => {
    let a = 1;
    if (x.kosul?.var?.length) a *= 12;
    if (s.dilekBayraklari && sahneDilegeDokunur(x, s.dilekBayraklari)) a *= 2.5;
    if (s.resimler?.length) {
      if (s.resimler[s.resimler.length - 1] === x.resim) a *= 0.1;
      else if (s.resimler.includes(x.resim)) a *= 0.4;
    }
    if (tercih && x.secim.tur === tercih) a *= 3;
    else if (s.gecmis.length && x.secim.tur === s.gecmis[s.gecmis.length - 1]) a *= 0.4;
    return a;
  });
}

/** Açık bayraklara en çok uyan son; eşitlikte kura. */
export function sonSec(rng: Rng, dizi: Dizi, bayraklar: ReadonlySet<string>): Son {
  const uyan = dizi.sonlar.filter((s) => kosulTutar(s.kosul, bayraklar));
  const havuz = uyan.length ? uyan : dizi.sonlar.filter((s) => !s.kosul?.var?.length);
  const puan = (s: Son) => (s.kosul?.var?.length ?? 0) * 2 + (s.kosul?.yok?.length ? 1 : 0);
  const enIyi = Math.max(...havuz.map(puan));
  return rng.sec(havuz.filter((s) => puan(s) === enIyi));
}

/** Bayrakları seçeneğe göre günceller. */
export function bayrakUygula(bayraklar: Set<string>, ac?: readonly string[], kapat?: readonly string[]): void {
  for (const b of kapat ?? []) bayraklar.delete(b);
  for (const b of ac ?? []) bayraklar.add(b);
}

/**
 * Adı hikâyede en az geçenler öne çıkar. Eşitlikte kura. haric listesindekiler seçilmez (yetmezse seçilir).
 */
export function azGecenler(rng: Rng, kisiler: readonly string[], gorunme: ReadonlyMap<string, number>, adet: number, haric: readonly string[] = []): string[] {
  const sirala = (liste: readonly string[]) =>
    rng
      .karistir(liste)
      .map((id, i) => ({ id, i, g: gorunme.get(id) ?? 0 }))
      .sort((a, b) => a.g - b.g || a.i - b.i)
      .map((x) => x.id);
  const once = sirala(kisiler.filter((k) => !haric.includes(k)));
  const sonra = sirala(kisiler.filter((k) => haric.includes(k)));
  return [...once, ...sonra].slice(0, adet);
}

export interface KararSonucu {
  /** Grup ve kahraman: kazanan seçeneğin sırası. Kim: -1. */
  secilen: number;
  /** Kim: seçilen kişi. */
  kisi?: string;
  /** Seçenek (ya da kişi) başına oy, çoktan aza değil, seçenek sırasıyla; kimde çoktan aza. */
  dagilim: { anahtar: string; sayi: number }[];
  /** Puan alanlar. */
  puanlar: Record<string, number>;
  /** Kahraman kararında bilenler; grupta çoğunluk; kimde kazanana oy verenler. */
  dogrular: string[];
  /** Azınlıkta kalanlar ya da yanlış tahmin edenler. */
  yanilanlar: string[];
}

function ekle1(p: Record<string, number>, id: string, x: number): void {
  p[id] = (p[id] ?? 0) + x;
}

/** Grup kararı: çoğunluk kazanır, eşitlikte kura; kimse oy vermezse kura. */
export function grupSonucu(rng: Rng, oylar: ReadonlyMap<string, number>, secenekSayisi: number, kat = 1): KararSonucu {
  const sayilar = new Array<number>(secenekSayisi).fill(0);
  for (const no of oylar.values()) if (no >= 0 && no < secenekSayisi) sayilar[no]! += 1;
  const enCok = Math.max(...sayilar);
  const secilen = rng.sec(sayilar.map((s, i) => (s === enCok ? i : -1)).filter((i) => i >= 0));
  const puanlar: Record<string, number> = {};
  const dogrular: string[] = [];
  const yanilanlar: string[] = [];
  for (const [id, no] of oylar) {
    if (no === secilen) {
      dogrular.push(id);
      ekle1(puanlar, id, HIKAYE_PUAN.cogunluk * kat);
    } else yanilanlar.push(id);
  }
  return { secilen, dagilim: sayilar.map((sayi, i) => ({ anahtar: String(i), sayi })), puanlar, dogrular, yanilanlar };
}

/** Kahraman kararı: kahraman seçmediyse oyun onun yerine seçer. */
export function kahramanSonucu(
  rng: Rng,
  kahraman: string,
  secim: number | undefined,
  tahminler: ReadonlyMap<string, number>,
  secenekSayisi: number,
  kat = 1,
): KararSonucu {
  const secilen = secim !== undefined && secim >= 0 && secim < secenekSayisi ? secim : rng.tamsayi(secenekSayisi);
  const sayilar = new Array<number>(secenekSayisi).fill(0);
  const puanlar: Record<string, number> = {};
  const dogrular: string[] = [];
  const yanilanlar: string[] = [];
  for (const [id, no] of tahminler) {
    if (id === kahraman) continue;
    if (no >= 0 && no < secenekSayisi) sayilar[no]! += 1;
    if (no === secilen) {
      dogrular.push(id);
      ekle1(puanlar, id, HIKAYE_PUAN.dogru * kat);
    } else yanilanlar.push(id);
  }
  const kahramanPuani = Math.min(HIKAYE_PUAN.kahramanEnCok, yanilanlar.length * HIKAYE_PUAN.kahramanBasina) * kat;
  if (kahramanPuani) ekle1(puanlar, kahraman, kahramanPuani);
  return { secilen, dagilim: sayilar.map((sayi, i) => ({ anahtar: String(i), sayi })), puanlar, dogrular, yanilanlar };
}

/** Kim kararı: en çok oy alan aday; eşitlikte kura; kimse oy vermezse adaylardan kura. */
export function kimSonucu(rng: Rng, oylar: ReadonlyMap<string, string>, adaylar: readonly string[], kat = 1): KararSonucu {
  const sayac = new Map<string, number>();
  for (const k of oylar.values()) if (adaylar.includes(k)) sayac.set(k, (sayac.get(k) ?? 0) + 1);
  const enCok = Math.max(0, ...sayac.values());
  const enIyiler = enCok > 0 ? adaylar.filter((a) => sayac.get(a) === enCok) : [...adaylar];
  const kisi = rng.sec(enIyiler);
  const puanlar: Record<string, number> = {};
  const dogrular: string[] = [];
  const yanilanlar: string[] = [];
  for (const [id, k] of oylar) {
    if (k === kisi) {
      dogrular.push(id);
      ekle1(puanlar, id, HIKAYE_PUAN.kimOy * kat);
    } else yanilanlar.push(id);
  }
  ekle1(puanlar, kisi, HIKAYE_PUAN.secilen * kat);
  const dagilim = [...sayac].sort((a, b) => b[1] - a[1]).map(([anahtar, sayi]) => ({ anahtar, sayi }));
  return { secilen: -1, kisi, dagilim, puanlar, dogrular, yanilanlar };
}

// ---------- Olasılık sayısı ----------

const adCarpani = (metin: string, oyuncu: number): bigint => {
  let c = 1n;
  if (metin.includes("{r")) c *= BigInt(Math.max(1, oyuncu - 1));
  if (metin.includes("{s")) c *= BigInt(Math.max(1, oyuncu - 2));
  if (metin.includes("{y")) c *= BigInt(Math.max(1, oyuncu - 1));
  return c;
};

/** Bir sahnenin, oyuncu adlarıyla birlikte, kaç farklı metinle oynanabileceği (anlatım × sonuç). */
export function sahneCesidi(s: Sahne, oyuncu: number): bigint {
  const anlatim = s.anlatim.reduce((t, m) => t + adCarpani(m, oyuncu), 0n);
  const sonuclar =
    s.secim.tur === "kim"
      ? BigInt(Math.max(1, oyuncu)) * adCarpani(s.secim.sonuc, oyuncu)
      : s.secim.secenekler.reduce((t, c) => t + adCarpani(c.sonuc, oyuncu), 0n);
  return anlatim * sonuclar;
}

/**
 * Bu odada oynanabilecek farklı hikâye sayısı için alt sınır. Yalnızca kosulsuz sahneler sayılır:
 * açılış seçimi × yol sahnelerinin sıralı dizilişi × doruk × son, her sahnede anlatım ve sonuç çeşidi,
 * adı geçen oyuncuların dağılımıyla. Koşullu ve devam sahneleri sayıyı yalnızca büyütür.
 */
export function olasilikSayisi(dizi: Dizi, sahneAdedi: number, oyuncu: number): bigint {
  const kosulsuz = (b: Bolum) => dizi.sahneler.filter((s) => s.bolum === b && !s.devam && !s.kosul?.var?.length);
  const toplam = (liste: Sahne[]) => liste.reduce((t, s) => t + sahneCesidi(s, oyuncu), 0n);
  const yol = kosulsuz("yol");
  const yolAdim = Math.max(0, Math.min(sahneAdedi - 2, yol.length));
  // Sıralı seçim: ilk adımda bütün yol sahnelerinin toplamı, sonraki adımlarda ortalaması kadar azalan.
  const ortalama = toplam(yol) / BigInt(Math.max(1, yol.length));
  let yolSayi = 1n;
  for (let i = 0; i < yolAdim; i++) yolSayi *= BigInt(yol.length - i) * ortalama;
  const sonlar = BigInt(dizi.sonlar.length);
  return toplam(kosulsuz("acilis")) * yolSayi * toplam(kosulsuz("doruk")) * sonlar;
}

/** Büyük sayıyı okunur Türkçe yazar: "3,2 milyon", "41 trilyon", "1 sekstilyon üstü". */
export function sayiOku(n: bigint): string {
  const adlar = ["", "bin", "milyon", "milyar", "trilyon", "katrilyon", "kentilyon", "sekstilyon", "septilyon", "oktilyon"];
  if (n < 1000n) return String(n);
  let us = 0;
  let x = n;
  while (x >= 1000n && us < adlar.length - 1) {
    x /= 1000n;
    us++;
  }
  if (n >= 1000n ** BigInt(adlar.length)) return `${adlar[adlar.length - 1]} üstü`;
  const bolen = 1000n ** BigInt(us);
  const ondalik = Number((n * 10n) / bolen) / 10;
  const metin = ondalik >= 100 ? String(Math.floor(ondalik)) : ondalik.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
  return `${metin} ${adlar[us]}`;
}

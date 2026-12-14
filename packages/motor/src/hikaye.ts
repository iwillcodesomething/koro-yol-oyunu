/**
 * Yol Hikâyesi kuralları. Saf fonksiyonlar; akış packages/oda içinde.
 *
 * Otobüs durak durak ilerler. Her durakta bir soru: kaptan gizlice cevaplar, ötekiler tahmin eder,
 * ya da herkes oy verir. Seçilen kişi o durağın yıldızıdır; hikâye satırı onun adıyla yazılır,
 * yıldız ne yapacağını seçer ve sonraki durağın kaptanı olur.
 */
import type { SoruTuru } from "@yol/protokol";
import type { Durak, Icerik, Soru } from "./icerik";
import type { Rng } from "./rng";
import { ekle, ekMi } from "./turkce";

export const HIKAYE_PUAN = {
  /** Kaptanın cevabını (ya da sıralamadaki birinciyi, ya da en çok oyu) bilene. */
  dogru: 100,
  /** Sırala: birinciyi bilemedi ama ilk üçten birini söyledi. */
  yakin: 40,
  /** Kaptana, onu tam bilen her kişi için. */
  kaptanBasina: 50,
  kaptanEnCok: 250,
} as const;

/**
 * Şablonu doldurur: {x} → "Ayşe", {x:e} → "Ayşe'ye", {k:in} → "Can'ın".
 * {e} (eşya) ve {n} (sayı) ek almaz, kesme işareti de almaz.
 * Bilinmeyen yer tutucu olduğu gibi kalmaz, "biri" olur.
 */
export function doldur(sablon: string, adlar: Readonly<Record<string, string>>): string {
  return sablon.replace(/\{([a-z]+)(?::([a-z]+))?\}/g, (_, ad: string, ek?: string) => {
    const deger = adlar[ad] ?? "biri";
    return ek && ekMi(ek) ? ekle(deger, ek, true) : deger;
  });
}

// ---------- Plan ----------

/**
 * Oyunun durakları, yolculuk sırasıyla: bir kalkış, ortada yol durakları, sonda varış (7 ve üstünde iki).
 * Kullanılmamış duraklar önce gelir; yol duraklarında aynı resim mümkün olduğunca tekrarlanmaz.
 * Dönen değer durak sıra numaraları.
 */
export function durakPlani(rng: Rng, duraklar: readonly Durak[], adet: number, kullanilan: ReadonlySet<string> = new Set()): number[] {
  const varisSayi = adet >= 7 ? 2 : 1;
  const yolSayi = Math.max(0, adet - 1 - varisSayi);
  const sec = (asama: Durak["asama"], n: number, r: Rng): number[] => {
    const tum = duraklar.map((d, i) => ({ d, i })).filter((x) => x.d.asama === asama);
    const taze = r.karistir(tum.filter((x) => !kullanilan.has(x.d.id)));
    const eski = r.karistir(tum.filter((x) => kullanilan.has(x.d.id)));
    const secilen: typeof tum = [];
    const resimler = new Set<string>();
    // Önce kullanılmamışlar, her grupta önce farklı resimler.
    for (const grup of [taze, eski]) {
      for (const farkli of [true, false]) {
        for (const x of grup) {
          if (secilen.length >= n) break;
          if (secilen.includes(x) || (farkli && resimler.has(x.d.resim))) continue;
          secilen.push(x);
          resimler.add(x.d.resim);
        }
      }
    }
    // Yolculuk sırası; aynı saatte rastgele.
    const sira = new Map(secilen.map((x) => [x, r.sayi()]));
    return secilen.sort((a, b) => a.d.saat - b.d.saat || sira.get(a)! - sira.get(b)!).map((x) => x.i);
  };
  const yol = sec("yol", yolSayi, rng.catal("yol"));
  // Art arda aynı resim varsa yer değiştirmeyi dene.
  for (let i = 1; i < yol.length; i++) {
    if (duraklar[yol[i]!]!.resim !== duraklar[yol[i - 1]!]!.resim) continue;
    const j = yol.findIndex((x, k) => k > i && duraklar[x]!.resim !== duraklar[yol[i - 1]!]!.resim);
    if (j > i) [yol[i], yol[j]] = [yol[j]!, yol[i]!];
  }
  return [...sec("kalkis", 1, rng.catal("kalkis")), ...yol, ...sec("varis", varisSayi, rng.catal("varis"))].slice(0, Math.max(adet, 1));
}

/**
 * Her durağın soru türü. İlk durak herkesin oy verdiği soru (ısınma, kaptan yok).
 * Sonra çoğunlukla "kim", arada "sırala" ve "herkes"; herkes art arda gelmez.
 * Sırala için en küçük otobüste en az 4 kişi gerekir; 5 ve üstünde en az bir sırala olur.
 */
export function soruTurPlani(rng: Rng, adet: number, enKucukGrup: number): SoruTuru[] {
  const siralaOlur = enKucukGrup >= 4;
  const turler: SoruTuru[] = ["herkes"];
  for (let i = 1; i < adet; i++) {
    const onceki = turler[i - 1];
    const secenek: [SoruTuru, number][] = [
      ["kim", 0.5],
      ["sirala", siralaOlur && onceki !== "sirala" ? 0.25 : 0],
      ["herkes", onceki === "herkes" ? 0 : 0.25],
    ];
    turler.push(rng.agirlikliSec(secenek.filter((s) => s[1] > 0), (s) => s[1])[0]);
  }
  if (enKucukGrup >= 5 && adet >= 4 && !turler.includes("sirala")) {
    const kimler = turler.map((t, i) => (t === "kim" && i >= 2 ? i : -1)).filter((i) => i >= 0);
    if (kimler.length) turler[rng.sec(kimler)] = "sirala";
  }
  return turler;
}

/** Duraktan istenen türde bir soru. */
export function soruSec(rng: Rng, durak: Durak, tur: SoruTuru): Soru {
  const uygun = durak.sorular.filter((s) => s.tur === tur);
  return rng.sec(uygun.length ? uygun : durak.sorular);
}

/** Durağın iki giriş satırından biri. */
export function girisSec(rng: Rng, durak: Durak): string {
  return rng.sec(durak.girisler);
}

/** Yıldıza gösterilecek iki hamlenin numaraları (içerikteki sırayla). */
export function hamleSecenekleri(rng: Rng, durak: Durak): number[] {
  const tum = durak.hamleler.map((_, i) => i);
  return rng.ornekle(tum, Math.min(2, tum.length)).sort((a, b) => a - b);
}

/** Tanışmada cevap vermeyene eşya: oyunda kullanılmamış olanlardan. */
export function esyaSec(rng: Rng, icerik: Icerik, kullanilan: ReadonlySet<string>): string {
  const taze = icerik.tanisma.esyalar.filter((e) => !kullanilan.has(e));
  return rng.sec(taze.length ? taze : icerik.tanisma.esyalar);
}

/**
 * Sonraki kaptan: önceki durağın yıldızı. Ama kaptanlık bir kişide toplanmasın:
 * aday en az kaptanlık yapandan iki fazla yapmışsa ya da az önce kaptansa, en az yapanlardan biri seçilir.
 */
export function kaptanSec(
  rng: Rng,
  uyeler: readonly string[],
  aday: string | undefined,
  sayac: ReadonlyMap<string, number>,
  son?: string,
): string | undefined {
  if (!uyeler.length) return undefined;
  const say = (id: string) => sayac.get(id) ?? 0;
  const enAz = Math.min(...uyeler.map(say));
  if (aday && uyeler.includes(aday) && aday !== son && say(aday) <= enAz + 1) return aday;
  const enAzlar = uyeler.filter((id) => say(id) === enAz && id !== son);
  const havuz = enAzlar.length ? enAzlar : uyeler.filter((id) => id !== son);
  return rng.sec(havuz.length ? havuz : uyeler);
}

// ---------- Puan ----------

export interface SoruSonucu {
  /** Durağın yıldızı. */
  yildiz?: string;
  ikinci?: string;
  ucuncu?: string;
  dogrular: string[];
  yakinlar: string[];
  puanlar: Record<string, number>;
  /** Herkes sorusu: oy sayımı. */
  oylar?: { id: string; sayi: number }[];
}

const ekle_ = (p: Record<string, number>, id: string, n: number) => {
  if (n) p[id] = (p[id] ?? 0) + n;
};

/** Kim: kaptanın seçtiğini bilen 100, kaptan bilen başına 50 (en çok 250). */
export function kimSonucu(kaptan: string, secim: string | undefined, tahminler: ReadonlyMap<string, string>, kat = 1): SoruSonucu {
  const puanlar: Record<string, number> = {};
  if (!secim) return { dogrular: [], yakinlar: [], puanlar };
  const dogrular = [...tahminler].filter(([id, t]) => id !== kaptan && t === secim).map(([id]) => id);
  for (const id of dogrular) ekle_(puanlar, id, HIKAYE_PUAN.dogru * kat);
  ekle_(puanlar, kaptan, Math.min(HIKAYE_PUAN.kaptanEnCok, dogrular.length * HIKAYE_PUAN.kaptanBasina) * kat);
  return { yildiz: secim, dogrular, yakinlar: [], puanlar };
}

/** Sırala: ötekiler birinciyi tahmin eder. Birinci 100, ilk üçten biri 40; kaptan tam bilen başına 50. */
export function siralaSonucu(kaptan: string, sira: readonly string[], tahminler: ReadonlyMap<string, string>, kat = 1): SoruSonucu {
  const puanlar: Record<string, number> = {};
  const [bir, iki, uc] = sira;
  if (!bir) return { dogrular: [], yakinlar: [], puanlar };
  const dogrular: string[] = [];
  const yakinlar: string[] = [];
  for (const [id, t] of tahminler) {
    if (id === kaptan) continue;
    if (t === bir) dogrular.push(id);
    else if (t === iki || t === uc) yakinlar.push(id);
  }
  for (const id of dogrular) ekle_(puanlar, id, HIKAYE_PUAN.dogru * kat);
  for (const id of yakinlar) ekle_(puanlar, id, HIKAYE_PUAN.yakin * kat);
  ekle_(puanlar, kaptan, Math.min(HIKAYE_PUAN.kaptanEnCok, dogrular.length * HIKAYE_PUAN.kaptanBasina) * kat);
  return { yildiz: bir, ...(iki ? { ikinci: iki } : {}), ...(uc ? { ucuncu: uc } : {}), dogrular, yakinlar, puanlar };
}

/** Herkes: en çok oyu alan yıldızdır (eşitlikte kura); ona oy veren 100 alır. */
export function herkesSonucu(rng: Rng, oylar: ReadonlyMap<string, string>, kat = 1): SoruSonucu {
  const puanlar: Record<string, number> = {};
  const sayim = new Map<string, number>();
  for (const [id, t] of oylar) if (id !== t) sayim.set(t, (sayim.get(t) ?? 0) + 1);
  const sirali = [...sayim].map(([id, sayi]) => ({ id, sayi })).sort((a, b) => b.sayi - a.sayi);
  const enCok = sirali[0]?.sayi ?? 0;
  if (!enCok) return { dogrular: [], yakinlar: [], puanlar, oylar: [] };
  const yildiz = rng.sec(sirali.filter((s) => s.sayi === enCok)).id;
  const dogrular = [...oylar].filter(([id, t]) => t === yildiz && id !== yildiz).map(([id]) => id);
  for (const id of dogrular) ekle_(puanlar, id, HIKAYE_PUAN.dogru * kat);
  // Yıldız öne, sonra çoktan aza.
  const oySirasi = [...sirali.filter((s) => s.id === yildiz), ...sirali.filter((s) => s.id !== yildiz)];
  return { yildiz, dogrular, yakinlar: [], puanlar, oylar: oySirasi };
}

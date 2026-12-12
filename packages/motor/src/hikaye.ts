/**
 * Yol Hikâyesi kuralları. Saf fonksiyonlar; akış packages/oda içinde.
 *
 * Her bölümde herkes gizlice birini seçer ve ona iyilik, kazık ya da ortaklık yapar.
 * Hamleler çiftler hâlinde çözülür: karşılıklı ortaklık ittifaktır, iyiliğe kazık ihanettir…
 * Her olay kısa bir hikâye satırına dönüşür; en çarpıcı olanlar herkesin ekranına çıkar.
 */
import type { Hamle, OlayTuru } from "@yol/protokol";
import { HEDEF_TURLERI, TERS_KOSELER, type HedefTuru, type Icerik, type Sahne, type TersKoseId } from "./icerik";
import type { Rng } from "./rng";
import { ekle, ekMi } from "./turkce";

/** Olay başına temel puanlar: a hamleyi yapan, b hedefi, c kurtaran. */
export const HIKAYE_PUAN: Record<OlayTuru, { a: number; b: number; c?: number }> = {
  ittifak: { a: 40, b: 40 },
  dostluk: { a: 30, b: 30 },
  ihanet: { a: 50, b: -20 },
  karsilikliKazik: { a: -10, b: -10 },
  iyilik: { a: 10, b: 20 },
  yalnizOrtak: { a: 0, b: 10 },
  kazik: { a: 30, b: -20 },
  kurtarildi: { a: -10, b: 0, c: 15 },
};

export const GOREV_PUANI = 60;
export const KURSU_PUAN = { inandi: 20, inanmadi: -30 } as const;

/** Açılışta öne çıkma sırası. */
const AGIRLIK: Record<OlayTuru, number> = {
  ihanet: 6,
  kurtarildi: 5,
  karsilikliKazik: 4,
  ittifak: 3,
  kazik: 3,
  dostluk: 2,
  iyilik: 1,
  yalnizOrtak: 1,
};

const DOSTCA = new Set<Hamle>(["iyilik", "ortak"]);
const KAZIK_OLAYLARI = new Set<OlayTuru>(["kazik", "ihanet", "karsilikliKazik"]);
const DOST_OLAYLARI = new Set<OlayTuru>(["iyilik", "dostluk", "ittifak", "yalnizOrtak"]);

export interface HamleKaydi {
  a: string;
  b: string;
  hamle: Hamle;
}

export interface CozulmusOlay {
  tur: OlayTuru;
  a: string;
  b: string;
  c?: string;
  puanlar: Record<string, number>;
}

export interface TersDurumu {
  id: TersKoseId;
  /** "yildiz" bölümünde herkesin gözü üstünde olan. */
  yildiz?: string;
  /** "intikam" bölümü: geçen bölüm kazık yiyenler. */
  intikamcilar?: ReadonlySet<string>;
}

export interface Hedef {
  tur: HedefTuru;
  x?: string;
}

export interface KursuKaydi {
  sanik: string;
  inandi: boolean;
}

/** Bir oyunun hedef değerlendirmesi için tuttuğu kayıt. */
export interface OyunKaydi {
  hamleler: HamleKaydi[][];
  olaylar: CozulmusOlay[][];
  kursuler: KursuKaydi[];
}

// ---------- Metin ----------

/**
 * Şablonu doldurur: {a} → "Ayşe", {a:e} → "Ayşe'ye", {b:in} → "Can'ın".
 * Bilinmeyen yer tutucu olduğu gibi kalmaz, "biri" olur.
 */
export function doldur(sablon: string, adlar: Readonly<Record<string, string>>): string {
  return sablon.replace(/\{([a-z]+)(?::([a-z]+))?\}/g, (_, ad: string, ek?: string) => {
    const deger = adlar[ad] ?? "biri";
    return ek && ekMi(ek) ? ekle(deger, ek, true) : deger;
  });
}

// ---------- Dağıtım ----------

/** Her oyuncuya farklı bir unvan. Unvan sayısından fazla oyuncu varsa baştan döner. */
export function karakterDagit(rng: Rng, oyuncular: readonly string[], roller: Icerik["roller"]): Map<string, { rol: string; huy: string }> {
  const karisik = rng.karistir([...roller]);
  return new Map(oyuncular.map((id, i) => {
    const r = karisik[i % karisik.length]!;
    return [id, { rol: r.ad, huy: r.huy }];
  }));
}

/** Herkesi başka birine eşler; kimse kendine düşmez (en az iki kişi varsa). */
export function eslestir(rng: Rng, oyuncular: readonly string[]): Map<string, string> {
  const karisik = rng.karistir([...oyuncular]);
  const m = new Map<string, string>();
  if (karisik.length < 2) return m;
  karisik.forEach((id, i) => m.set(id, karisik[(i + 1) % karisik.length]!));
  return m;
}

const X_LI = new Set<HedefTuru>(["iyilikIki", "ittifak", "kazikAt", "kazikYe", "karsilikli"]);

/** Gizli görevler. Kişi hedefli görevler daha sık; hedefler herkese dağılır. */
export function hedefDagit(rng: Rng, oyuncular: readonly string[], bolumSayisi: number): Map<string, Hedef> {
  const es = eslestir(rng.catal("x"), oyuncular);
  const turler = HEDEF_TURLERI.filter((t) => t !== "ucKisi" || bolumSayisi >= 3).filter((t) => t !== "iyilikIki" || bolumSayisi >= 2);
  const m = new Map<string, Hedef>();
  for (const id of oyuncular) {
    const x = es.get(id);
    let tur = rng.agirlikliSec(turler, (t) => (X_LI.has(t) ? 3 : 1));
    if (X_LI.has(tur) && !x) tur = "temiz";
    m.set(id, X_LI.has(tur) ? { tur, x } : { tur });
  }
  return m;
}

export function hedefMetni(icerik: Icerik, h: Hedef, adBul: (id: string) => string): string {
  return doldur(icerik.hikaye.hedefler[h.tur], { x: h.x ? adBul(h.x) : "biri" });
}

/**
 * Bölüm sahneleri: kullanılmamışlar önce, art arda aynı resim yok.
 * Dönen değer sahne sıra numaraları.
 */
export function sahneSec(rng: Rng, sahneler: readonly Sahne[], adet: number, kullanilan: ReadonlySet<number>): number[] {
  const tum = sahneler.map((_, i) => i);
  let havuz = rng.karistir(tum.filter((i) => !kullanilan.has(i)));
  if (havuz.length < adet) havuz = [...havuz, ...rng.karistir(tum.filter((i) => kullanilan.has(i)))];
  const secilen: number[] = [];
  const yerler = new Set<string>();
  // Önce farklı yerlerden, sonra kalanlardan.
  for (const tur of [0, 1]) {
    for (const i of havuz) {
      if (secilen.length >= adet) break;
      if (secilen.includes(i)) continue;
      const s = sahneler[i]!;
      if (tur === 0 && yerler.has(s.resim)) continue;
      secilen.push(i);
      yerler.add(s.resim);
    }
  }
  // Art arda aynı resim gelmesin.
  for (let i = 1; i < secilen.length; i++) {
    if (sahneler[secilen[i]!]!.resim !== sahneler[secilen[i - 1]!]!.resim) continue;
    const j = secilen.findIndex((x, k) => k > i && sahneler[x]!.resim !== sahneler[secilen[i - 1]!]!.resim);
    if (j > 0) [secilen[i], secilen[j]] = [secilen[j]!, secilen[i]!];
  }
  return secilen;
}

/** İlk bölüm pazarlık, son bölüm final; aradakiler birbirinden farklı ters köşeler. */
export function tersKoseleriSec(rng: Rng, bolumSayisi: number): TersKoseId[] {
  const orta = rng.karistir(TERS_KOSELER.filter((t) => t !== "pazarlik" && t !== "final"));
  const sonuc: TersKoseId[] = [];
  for (let i = 0; i < bolumSayisi; i++) {
    if (i === 0) sonuc.push("pazarlik");
    else if (i === bolumSayisi - 1) sonuc.push("final");
    else sonuc.push(orta[(i - 1) % orta.length]!);
  }
  return sonuc;
}

// ---------- Çözüm ----------

function carpan(o: Omit<CozulmusOlay, "puanlar">, ters: TersDurumu | undefined, kat: number): number {
  let k = kat;
  if (!ters) return k;
  if (ters.id === "cifteKazik" && KAZIK_OLAYLARI.has(o.tur)) k *= 2;
  if (ters.id === "bayram" && DOST_OLAYLARI.has(o.tur)) k *= 2;
  if (ters.id === "yildiz" && ters.yildiz && (o.a === ters.yildiz || o.b === ters.yildiz)) k *= 2;
  if (ters.id === "intikam" && ters.intikamcilar?.has(o.a) && (o.tur === "kazik" || o.tur === "ihanet")) k *= 2;
  return k;
}

/**
 * Bölümün hamlelerini olaylara çevirir. Her yönlü hamle tek bir olaya girer:
 * iki kişi birbirine hamle yaptıysa tek olay, yapmadıysa tek yönlü olay.
 */
export function bolumuCoz(hamleler: readonly HamleKaydi[], ters?: TersDurumu, kat = 1): CozulmusOlay[] {
  const yonlu = new Map<string, HamleKaydi>();
  for (const h of hamleler) if (h.a !== h.b) yonlu.set(`${h.a}>${h.b}`, h);
  const dostcaAlan = new Map<string, string[]>();
  for (const h of yonlu.values()) {
    if (!DOSTCA.has(h.hamle)) continue;
    dostcaAlan.set(h.b, [...(dostcaAlan.get(h.b) ?? []), h.a].sort());
  }
  const islenen = new Set<string>();
  const olaylar: CozulmusOlay[] = [];
  const ekle = (o: Omit<CozulmusOlay, "puanlar">) => {
    const p = HIKAYE_PUAN[o.tur];
    const k = carpan(o, ters, kat);
    const puanlar: Record<string, number> = {};
    const yaz = (id: string | undefined, d: number | undefined) => {
      if (id && d) puanlar[id] = (puanlar[id] ?? 0) + d * k;
    };
    yaz(o.a, p.a);
    yaz(o.b, p.b);
    yaz(o.c, p.c);
    olaylar.push({ ...o, puanlar });
  };
  const sirali = [...yonlu.values()].sort((x, y) => (x.a + x.b < y.a + y.b ? -1 : 1));
  for (const h of sirali) {
    const anahtar = `${h.a}>${h.b}`;
    if (islenen.has(anahtar)) continue;
    islenen.add(anahtar);
    const ters_ = yonlu.get(`${h.b}>${h.a}`);
    if (ters_) {
      islenen.add(`${h.b}>${h.a}`);
      const x = h.hamle;
      const y = ters_.hamle;
      if (x === "ortak" && y === "ortak") ekle({ tur: "ittifak", a: h.a, b: h.b });
      else if (DOSTCA.has(x) && DOSTCA.has(y)) ekle({ tur: "dostluk", a: h.a, b: h.b });
      else if (x === "kazik" && y === "kazik") ekle({ tur: "karsilikliKazik", a: h.a, b: h.b });
      else if (x === "kazik") ekle({ tur: "ihanet", a: h.a, b: h.b });
      else ekle({ tur: "ihanet", a: h.b, b: h.a });
      continue;
    }
    if (h.hamle === "iyilik") ekle({ tur: "iyilik", a: h.a, b: h.b });
    else if (h.hamle === "ortak") ekle({ tur: "yalnizOrtak", a: h.a, b: h.b });
    else {
      const kurtaran = (dostcaAlan.get(h.b) ?? []).find((c) => c !== h.a);
      if (kurtaran) ekle({ tur: "kurtarildi", a: h.a, b: h.b, c: kurtaran });
      else ekle({ tur: "kazik", a: h.a, b: h.b });
    }
  }
  return olaylar;
}

const toplamPuan = (o: CozulmusOlay) => Object.values(o.puanlar).reduce((t, p) => t + Math.abs(p), 0);

/** Olayları çarpıcılığa göre sıralar. */
export function olaylariSirala(olaylar: readonly CozulmusOlay[]): CozulmusOlay[] {
  return [...olaylar].sort((x, y) => AGIRLIK[y.tur] - AGIRLIK[x.tur] || toplamPuan(y) - toplamPuan(x));
}

/** Kürsüye çıkacak kişi: önce ihanet eden, sonra en çok kazık atan, sonra karşılıklı kazıkçı. */
export function sanikSec(rng: Rng, olaylar: readonly CozulmusOlay[]): { sanik: string; b: string } | undefined {
  const ihanet = olaylar.filter((o) => o.tur === "ihanet");
  if (ihanet.length) {
    const o = rng.sec(ihanet);
    return { sanik: o.a, b: o.b };
  }
  const kazik = olaylar.filter((o) => o.tur === "kazik" || o.tur === "kurtarildi");
  if (kazik.length) {
    const sayi = new Map<string, number>();
    for (const o of kazik) sayi.set(o.a, (sayi.get(o.a) ?? 0) + 1);
    const enCok = Math.max(...sayi.values());
    const o = rng.sec(kazik.filter((x) => sayi.get(x.a) === enCok));
    return { sanik: o.a, b: o.b };
  }
  const karsilikli = olaylar.filter((o) => o.tur === "karsilikliKazik");
  if (karsilikli.length) {
    const o = rng.sec(karsilikli);
    return { sanik: o.a, b: o.b };
  }
  return undefined;
}

/** Olayı kısa bir hikâye satırına çevirir. Sahnenin kendi satırı bir kez kullanılır, sonra genel satırlar. */
export function satirYaz(
  rng: Rng,
  icerik: Icerik,
  sahne: Sahne,
  o: CozulmusOlay,
  adBul: (id: string) => string,
  kullanilanSahneSatiri: Set<string>,
): string {
  const adlar = { a: adBul(o.a), b: adBul(o.b), c: o.c ? adBul(o.c) : "biri" };
  if (o.tur === "iyilik" || o.tur === "kazik" || o.tur === "ihanet" || o.tur === "ittifak") {
    if (!kullanilanSahneSatiri.has(o.tur)) {
      kullanilanSahneSatiri.add(o.tur);
      return doldur(sahne.satirlar[o.tur], adlar);
    }
  }
  return doldur(rng.sec(icerik.hikaye.genel[o.tur]), adlar);
}

/** Bu oyuncu bu olayda kazık yedi mi? */
export function kazikYediMi(o: CozulmusOlay, id: string): boolean {
  if (o.tur === "karsilikliKazik") return o.a === id || o.b === id;
  return (o.tur === "kazik" || o.tur === "ihanet") && o.b === id;
}

// ---------- Görevler ----------

export function hedefTuttuMu(id: string, h: Hedef, k: OyunKaydi): boolean {
  const olaylar = k.olaylar.flat();
  const hamleler = k.hamleler.flat();
  const ikili = (o: CozulmusOlay, x: string) => (o.a === id && o.b === x) || (o.a === x && o.b === id);
  switch (h.tur) {
    case "iyilikIki":
      return hamleler.filter((m) => m.a === id && m.b === h.x && DOSTCA.has(m.hamle)).length >= 2;
    case "ittifak":
      return olaylar.some((o) => o.tur === "ittifak" && ikili(o, h.x!));
    case "kazikAt":
      return olaylar.some((o) => KAZIK_OLAYLARI.has(o.tur) && ((o.a === id && o.b === h.x) || (o.tur === "karsilikliKazik" && ikili(o, h.x!))));
    case "kazikYe":
      return olaylar.some(
        (o) => ((o.tur === "kazik" || o.tur === "ihanet" || o.tur === "kurtarildi") && o.a === h.x && o.b === id) || (o.tur === "karsilikliKazik" && ikili(o, h.x!)),
      );
    case "ucKisi":
      return new Set(hamleler.filter((m) => m.a === id && DOSTCA.has(m.hamle)).map((m) => m.b)).size >= 3;
    case "temiz":
      return !olaylar.some((o) => kazikYediMi(o, id));
    case "kursu":
      return k.kursuler.some((x) => x.sanik === id && x.inandi);
    case "karsilikli":
      return olaylar.some((o) => (o.tur === "dostluk" || o.tur === "ittifak") && ikili(o, h.x!));
    case "ihanet":
      return olaylar.some((o) => o.tur === "ihanet" && o.a === id);
  }
}

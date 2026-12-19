/**
 * Kişilik testi ve gizli dilekler. Saf fonksiyonlar; akış packages/oda içinde.
 *
 * Oyuncu oyundan önce kendi telefonunda testi çözer. Cevaplar altı eksende bir puan verir; puan en çok hangi
 * "yol tipine" benziyorsa oyuncu o tiptir. Tip, oyuncunun gizli dileğini, her sahnede telefonunda gördüğü kendi
 * satırını ve finaldeki kişisel kapanışını belirler. Oyunda nasıl davrandığı (çoğunlukla mı gitti, azınlıkta mı
 * kaldı, kahraman oldu mu) eksenlere küçük düzeltmeler olarak telefona geri döner: oyun her seferinde biraz daha
 * iyi tanır.
 */
import { EKSENLER, SAHNE_ORTAMI, type Eksen, type Kisilik, type SahneResmi, type Secenek, type YolTipi } from "./icerik";
import type { OyuncuIstatistigi } from "./oduller";
import type { Rng } from "./rng";

/** Soru kimliği → seçilen seçeneğin sırası. */
export type Cevaplar = Record<string, number>;
export type EksenPuani = Record<Eksen, number>;

/** Oyunun düzeltmesi testin önüne geçmesin: eksen başına en çok bu kadar. */
export const AYAR_SINIRI = 6;

export const DILEK_PUANI = 150;

const sifir = (): EksenPuani => Object.fromEntries(EKSENLER.map((e) => [e, 0])) as EksenPuani;

/** Cevaplardan ham eksen puanı; ayar oyunlardan gelen düzeltme. Geçersiz cevaplar sayılmaz. */
export function eksenHesapla(k: Kisilik, cevaplar: Readonly<Record<string, unknown>>, ayar?: Readonly<Partial<Record<string, unknown>>>): EksenPuani {
  const p = sifir();
  for (const q of k.sorular) {
    const c = cevaplar[q.id];
    const sec = typeof c === "number" && Number.isInteger(c) ? q.secenekler[c] : undefined;
    for (const [e, x] of Object.entries(sec?.etki ?? {})) p[e as Eksen] += x ?? 0;
  }
  for (const e of EKSENLER) {
    const a = ayar?.[e];
    if (typeof a === "number" && Number.isFinite(a)) p[e] += Math.max(-AYAR_SINIRI, Math.min(AYAR_SINIRI, a));
  }
  return p;
}

/** Testteki cevap sayısı. */
export function cevapSayisi(k: Kisilik, cevaplar: Readonly<Record<string, unknown>>): number {
  return k.sorular.filter((q) => {
    const c = cevaplar[q.id];
    return typeof c === "number" && Number.isInteger(c) && c >= 0 && c < q.secenekler.length;
  }).length;
}

/** Rastgele cevaplanınca eksenin beklenen puanı: tipe bakarken bu çıkarılır, ortadaki tip kayırılmasın. */
function ortalamalar(k: Kisilik): EksenPuani {
  const o = sifir();
  for (const q of k.sorular) {
    for (const c of q.secenekler) for (const [e, x] of Object.entries(c.etki)) o[e as Eksen] += (x ?? 0) / q.secenekler.length;
  }
  return o;
}

/**
 * Puana en çok benzeyen tip: önce yön (kosinüs benzerliği), eşitlikte uzaklık.
 * Test boşsa ya da puan sıfırsa ilk tip döner; oda böyle oyunculara tip kurayla verir.
 */
export function tipBul(k: Kisilik, p: EksenPuani): YolTipi {
  return tipSirasi(k, p)[0]!;
}

/** Tipler, puana benzerlik sırasıyla. */
export function tipSirasi(k: Kisilik, p: EksenPuani): YolTipi[] {
  const ort = ortalamalar(k);
  const v = EKSENLER.map((e) => p[e] - ort[e]);
  const boy = Math.hypot(...v) || 1;
  const puan = (t: YolTipi) => {
    const u = EKSENLER.map((e) => t.eksen[e]);
    const ub = Math.hypot(...u) || 1;
    return u.reduce((s, x, i) => s + x * v[i]!, 0) / (ub * boy);
  };
  return [...k.tipler].sort((a, b) => puan(b) - puan(a));
}

/** Puanın en belirgin iki ekseni, okunur: "Planlı, Önden giden". */
export function belirginEksenler(k: Kisilik, p: EksenPuani, adet = 2): string[] {
  const ort = ortalamalar(k);
  return EKSENLER.map((e) => ({ e, x: p[e] - ort[e] }))
    .filter((x) => Math.abs(x.x) >= 1)
    .sort((a, b) => Math.abs(b.x) - Math.abs(a.x))
    .slice(0, adet)
    .map(({ e, x }) => (x > 0 ? k.eksenler[e].arti : k.eksenler[e].eksi));
}

export function rastgeleCevaplar(rng: Rng, k: Kisilik): Cevaplar {
  return Object.fromEntries(k.sorular.map((q) => [q.id, rng.tamsayi(q.secenekler.length)]));
}

// ---------- Gizli dilek ----------

export interface Dilek {
  bayrak: string;
  /** var: yolculuk bittiğinde bu bayrak açık olsun. yok: kapalı olsun. */
  istek: "var" | "yok";
}

export const dilekAnahtari = (d: Dilek): string => `${d.istek === "yok" ? "!" : ""}${d.bayrak}`;

/**
 * Tipin dileklerinden birini seçer. Odada az verilmiş dilekler ve dizide çok açılan bayraklar öne çıkar;
 * böylece dilekler çeşitlenir ve gerçekleşme şansı olur.
 */
export function dilekSec(rng: Rng, tip: YolTipi, verilen: ReadonlyMap<string, number>, acanSayisi: ReadonlyMap<string, number>): Dilek {
  const adaylar = tip.dilekler.map((d) => ({ bayrak: d.replace(/^!/, ""), istek: d.startsWith("!") ? ("yok" as const) : ("var" as const) }));
  return rng.agirlikliSec(adaylar, (d) => {
    const kez = verilen.get(dilekAnahtari(d)) ?? 0;
    const acan = acanSayisi.get(d.bayrak) ?? 0;
    return (1 / (1 + kez * 2)) * (d.istek === "var" ? Math.min(3, 0.5 + acan / 2) : 1);
  });
}

/** Dizide her bayrağı açan seçenek sayısı. */
export function bayrakAcanlari(sahneler: readonly { secim: { tur: string; secenekler?: readonly Secenek[]; bayrak?: readonly string[] } }[]): Map<string, number> {
  const m = new Map<string, number>();
  const say = (liste?: readonly string[]) => {
    for (const b of liste ?? []) m.set(b, (m.get(b) ?? 0) + 1);
  };
  for (const s of sahneler) {
    if (s.secim.secenekler) for (const c of s.secim.secenekler) say(c.bayrak);
    else say(s.secim.bayrak);
  }
  return m;
}

export function dilekTuttu(d: Dilek, bayraklar: ReadonlySet<string>): boolean {
  return d.istek === "var" ? bayraklar.has(d.bayrak) : !bayraklar.has(d.bayrak);
}

/** Bir seçenek oyuncunun dileğine yarar mı, ters mi düşer. */
export function dilekEtkisi(d: Dilek, ac?: readonly string[], kapat?: readonly string[]): "yarar" | "ters" | undefined {
  const acar = ac?.includes(d.bayrak) ?? false;
  const kapar = kapat?.includes(d.bayrak) ?? false;
  if (acar === kapar) return undefined;
  return acar === (d.istek === "var") ? "yarar" : "ters";
}

/** Bir sahnenin seçenekleri dileğe dokunuyor mu (sahne seçiminde dilekli sahneler öne çıksın). */
export function sahneDilegeDokunur(s: { secim: { secenekler?: readonly Secenek[]; bayrak?: readonly string[] } }, bayraklar: ReadonlySet<string>): boolean {
  if (!bayraklar.size) return false;
  if (s.secim.secenekler) return s.secim.secenekler.some((c) => [...(c.bayrak ?? []), ...(c.sil ?? [])].some((b) => bayraklar.has(b)));
  return (s.secim.bayrak ?? []).some((b) => bayraklar.has(b));
}

// ---------- Kişisel satırlar ----------

export function ortamBul(resim: string): "otobus" | "disari" | "sahne" {
  return SAHNE_ORTAMI[resim as SahneResmi] ?? "disari";
}

/** Bu oyunda o oyuncuya gösterilmemiş bir "an" satırı. */
export function anSec(rng: Rng, tip: YolTipi, resim: string, kullanilan: ReadonlySet<string>): string {
  const havuz = tip.anlar[ortamBul(resim)];
  const taze = havuz.filter((m) => !kullanilan.has(m));
  return rng.sec(taze.length ? taze : havuz);
}

/**
 * Oyunda görülen davranıştan eksenlere küçük düzeltme. Telefon bunu saklar ve sonraki testte puana ekler.
 * Çoğunlukla giden biraz daha "ortamın ortası", azınlıkta kalan biraz daha "atılgan", kahraman olan biraz daha "önden giden".
 */
export function gozlem(s: OyuncuIstatistigi): Partial<EksenPuani> {
  const yarim = (x: number) => Math.round(Math.max(-1, Math.min(1, x)) * 2) / 2;
  const g: Partial<EksenPuani> = {};
  const fark = s.cogunluk - s.muhalif;
  if (fark) {
    g.sosyal = yarim(fark / 4);
    g.atilgan = yarim(-fark / 4);
  }
  if (s.kahraman) g.lider = yarim(s.kahraman / 2);
  if (s.dogru >= 2) g.duygusal = yarim(s.dogru / 4);
  for (const e of Object.keys(g) as Eksen[]) if (!g[e]) delete g[e];
  return g;
}

/** Davranışın tek cümlesi: finalde "oyunda gördüğüm". */
export function gozlemCumlesi(s: OyuncuIstatistigi): string {
  const oy = s.cogunluk + s.muhalif;
  const parcalar: string[] = [];
  if (oy) {
    parcalar.push(
      s.muhalif > s.cogunluk
        ? `${oy} otobüs oylamasının ${s.muhalif} tanesinde azınlıkta kaldın`
        : `${oy} otobüs oylamasının ${s.cogunluk} tanesinde çoğunlukla gittin`,
    );
  }
  if (s.kahraman) parcalar.push(`${s.kahraman} kez kahraman oldun`);
  if (s.dogru) parcalar.push(`kahramanı ${s.dogru} kez bildin`);
  if (!parcalar.length) return "Bu yolculukta pek oy vermedin; seni bir dahaki sefere tanıyacağım.";
  const son = parcalar.pop()!;
  return `${parcalar.length ? `${parcalar.join(", ")} ve ${son}` : son}.`.replace(/^./, (c) => c.toLocaleUpperCase("tr-TR"));
}

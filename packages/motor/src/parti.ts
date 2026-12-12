/**
 * Parti oyununun kuralları: tur planı, puanlama, destan satırları ve ödüller.
 * Saf fonksiyonlar; zamanlayıcı ve bağlantı işleri packages/oda içinde.
 */
import type { Odul, TurSonucu, TurTuru } from "@yol/protokol";
import { BOSLUK, type Icerik } from "./icerik";
import { Rng } from "./rng";

export const PUAN = {
  /** Doldur: cevabına gelen her oy. */
  oy: 100,
  /** Doldur: en çok oy alan cevap(lar). */
  durakBirincisi: 100,
  /** Kim yapar: çoğunluğun seçtiğini seçmek. */
  kalabalik: 50,
  /** Kim yazdı: yazarı doğru bilmek. */
  dogruTahmin: 100,
  /** Kim yazdı: yazarın, yanlış tahmin eden her kişi için aldığı. */
  kandirma: 50,
} as const;

export interface PlanTuru {
  tur: TurTuru;
  soruId: string;
  durak: string;
  ikiKat: boolean;
}

export interface OyunPlani {
  turlar: PlanTuru[];
  unvanlar: Record<string, string>;
  emojiler: Record<string, string>;
  acilis: string;
  kapanis: string;
}

/** Tur türlerinin sırası: doldur ile açılır ve biter, araya kim yapar / kim yazdı girer. */
export function turSirasi(turSayisi: number): TurTuru[] {
  const dongu: TurTuru[] = ["doldur", "kimYapar", "kimYazdi"];
  const sira = Array.from({ length: turSayisi }, (_, i) => dongu[i % dongu.length] as TurTuru);
  sira[turSayisi - 1] = "doldur";
  return sira;
}

/** Diziden, yakın zamanda kullanılmamış olanları öne alarak tekrarsız n eleman seçer. */
function tazeSec<T>(rng: Rng, dizi: readonly T[], n: number, kullanildi: (x: T) => boolean): T[] {
  const taze = rng.karistir(dizi.filter((x) => !kullanildi(x)));
  const eski = rng.karistir(dizi.filter((x) => kullanildi(x)));
  return [...taze, ...eski].slice(0, n);
}

/**
 * Bir oyunun planı. `kullanilan`: bu odada son oyunlarda sorulan soru kimlikleri;
 * bunlar ancak taze soru kalmazsa yeniden seçilir.
 */
export function planKur(
  icerik: Icerik,
  oyuncuIdler: readonly string[],
  turSayisi: number,
  tohum: string,
  kullanilan: ReadonlySet<string> = new Set(),
): OyunPlani {
  const rng = Rng.tohumdan(tohum);
  const sira = turSirasi(turSayisi);
  const say = (t: TurTuru) => sira.filter((x) => x === t).length;
  const eski = (s: { id: string }) => kullanilan.has(s.id);
  const havuz: Record<TurTuru, string[]> = {
    doldur: tazeSec(rng.catal("doldur"), icerik.doldur, say("doldur"), eski).map((s) => s.id),
    kimYapar: tazeSec(rng.catal("kimYapar"), icerik.kimYapar, say("kimYapar"), eski).map((s) => s.id),
    kimYazdi: tazeSec(rng.catal("kimYazdi"), icerik.kimYazdi, say("kimYazdi"), eski).map((s) => s.id),
  };
  const duraklar = rng.catal("durak").ornekle(icerik.duraklar, turSayisi);
  const turlar = sira.map((tur, i) => ({
    tur,
    soruId: havuz[tur].shift() as string,
    durak: duraklar[i % duraklar.length] as string,
    ikiKat: i === turSayisi - 1,
  }));
  const unvanlar = rng.catal("unvan").karistir(icerik.unvanlar);
  const emojiler = rng.catal("emoji").karistir(icerik.emojiler);
  return {
    turlar,
    unvanlar: Object.fromEntries(oyuncuIdler.map((id, i) => [id, unvanlar[i % unvanlar.length] as string])),
    emojiler: Object.fromEntries(oyuncuIdler.map((id, i) => [id, emojiler[i % emojiler.length] as string])),
    acilis: rng.catal("acilis").sec(icerik.acilislar),
    kapanis: rng.catal("kapanis").sec(icerik.kapanislar),
  };
}

export function soruMetni(icerik: Icerik, tur: TurTuru, soruId: string): string {
  const liste = icerik[tur] as readonly { id: string; soru: string }[];
  return liste.find((s) => s.id === soruId)?.soru ?? "";
}

/**
 * Doldur oylamasında bir oyuncunun göreceği cevaplar: kendi cevabı hariç, en fazla `enCok` tane.
 * Kalabalık odada herkes farklı bir alt küme görür; her cevap yaklaşık eşit sayıda gösterilir.
 */
export function oylamaSecenekleri<T extends { id: string; yazanId: string }>(
  cevaplar: readonly T[],
  oyuncuId: string,
  enCok: number,
  tohum: string,
): T[] {
  const digerleri = cevaplar.filter((c) => c.yazanId !== oyuncuId);
  if (digerleri.length <= enCok) return Rng.tohumdan(`${tohum}/${oyuncuId}`).karistir(digerleri);
  // Cevaplar sabit bir halkaya dizilir; her oyuncu halkada kendi yerinden başlayan pencereyi görür.
  const halka = Rng.tohumdan(tohum).karistir(cevaplar);
  const sira = halka.findIndex((c) => c.yazanId === oyuncuId);
  const baslangic = sira >= 0 ? sira + 1 : Rng.tohumdan(`${tohum}/${oyuncuId}`).tamsayi(halka.length);
  const secilen: T[] = [];
  for (let i = 0; secilen.length < enCok && i < halka.length; i++) {
    const c = halka[(baslangic + i) % halka.length] as T;
    if (c.yazanId !== oyuncuId) secilen.push(c);
  }
  return Rng.tohumdan(`${tohum}/${oyuncuId}/k`).karistir(secilen);
}

export interface TurCikti {
  sonuc: TurSonucu;
  puanlar: Record<string, number>;
}

function ekle(puanlar: Record<string, number>, id: string, p: number) {
  puanlar[id] = (puanlar[id] ?? 0) + p;
}

function enCoklar(sayim: Map<string, number>): string[] {
  const en = Math.max(0, ...sayim.values());
  if (en === 0) return [];
  return [...sayim].filter(([, n]) => n === en).map(([id]) => id);
}

export function doldurSonucu(
  cevaplar: readonly { id: string; yazanId: string; metin: string }[],
  oylar: Readonly<Record<string, string>>,
  ikiKat: boolean,
): TurCikti {
  const kat = ikiKat ? 2 : 1;
  const sayim = new Map(cevaplar.map((c) => [c.id, 0]));
  for (const [oyVeren, cevapId] of Object.entries(oylar)) {
    const c = cevaplar.find((x) => x.id === cevapId);
    if (c && c.yazanId !== oyVeren) sayim.set(cevapId, (sayim.get(cevapId) ?? 0) + 1);
  }
  const puanlar: Record<string, number> = {};
  for (const c of cevaplar) {
    const oy = sayim.get(c.id) ?? 0;
    if (oy) ekle(puanlar, c.yazanId, oy * PUAN.oy * kat);
  }
  const kazananCevaplar = enCoklar(sayim);
  const kazananIdler = [...new Set(kazananCevaplar.map((id) => cevaplar.find((c) => c.id === id)?.yazanId as string))];
  for (const id of kazananIdler) ekle(puanlar, id, PUAN.durakBirincisi * kat);
  const sirali = [...cevaplar]
    .map((c) => ({ metin: c.metin, yazanId: c.yazanId, oy: sayim.get(c.id) ?? 0 }))
    .sort((a, b) => b.oy - a.oy);
  return { sonuc: { tur: "doldur", cevaplar: sirali, kazananIdler }, puanlar };
}

export function kimYaparSonucu(
  oylar: Readonly<Record<string, string>>,
  rozet: string,
  ikiKat: boolean,
): TurCikti {
  const kat = ikiKat ? 2 : 1;
  const sayim = new Map<string, number>();
  for (const secilen of Object.values(oylar)) sayim.set(secilen, (sayim.get(secilen) ?? 0) + 1);
  const kazananIdler = enCoklar(sayim);
  const bilenler = Object.entries(oylar)
    .filter(([, s]) => kazananIdler.includes(s))
    .map(([id]) => id);
  const puanlar: Record<string, number> = {};
  for (const id of bilenler) ekle(puanlar, id, PUAN.kalabalik * kat);
  const sirali = [...sayim].map(([oyuncuId, oy]) => ({ oyuncuId, oy })).sort((a, b) => b.oy - a.oy);
  return { sonuc: { tur: "kimYapar", oylar: sirali, kazananIdler, rozet, bilenler }, puanlar };
}

export function kimYazdiSonucu(
  yazanId: string,
  metin: string,
  tahminler: Readonly<Record<string, string>>,
  digerleri: readonly string[],
  ikiKat: boolean,
): TurCikti {
  const kat = ikiKat ? 2 : 1;
  const puanlar: Record<string, number> = {};
  const dogruBilenler: string[] = [];
  let kandirilan = 0;
  for (const [tahminEden, secilen] of Object.entries(tahminler)) {
    if (tahminEden === yazanId) continue;
    if (secilen === yazanId) {
      dogruBilenler.push(tahminEden);
      ekle(puanlar, tahminEden, PUAN.dogruTahmin * kat);
    } else kandirilan++;
  }
  if (kandirilan) ekle(puanlar, yazanId, kandirilan * PUAN.kandirma * kat);
  return {
    sonuc: { tur: "kimYazdi", metin, yazanId, dogruBilenler, kandirilan, digerleri: [...digerleri] },
    puanlar,
  };
}

/** Adları "Ayşe", "Ayşe ve Burak", "Ayşe, Burak ve Cem" diye birleştirir. */
export function adlariBirlestir(adlar: readonly string[]): string {
  if (adlar.length <= 1) return adlar[0] ?? "";
  return `${adlar.slice(0, -1).join(", ")} ve ${adlar[adlar.length - 1]}`;
}

export function doldurDestani(soru: string, cevap: string, ad: string): string {
  const [once = "", sonra = ""] = soru.split(BOSLUK);
  // Boşluk zaten tırnak ya da etiket içindeyse cevabı çıplak koy.
  const tirnakli = /["“#]$/.test(once) || /^["”]/.test(sonra);
  return `${once}${tirnakli ? cevap : `“${cevap}”`}${sonra} (${ad})`;
}

export function kimYaparDestani(kalip: string, adlar: readonly string[]): string {
  return kalip.replaceAll("{ad}", adlariBirlestir(adlar));
}

export function itirafDestani(kalip: string, ad: string, cevap: string): string {
  return kalip.replaceAll("{ad}", ad).replaceAll("{cevap}", cevap);
}

export interface OyuncuIstatistigi {
  id: string;
  puan: number;
  /** Doldur turlarında aldığı toplam oy. */
  oy: number;
  /** Kim yapar turlarında kazandığı rozet sayısı. */
  rozet: number;
  /** Kim yazdı turlarında kandırdığı kişi sayısı. */
  kandirma: number;
  /** Kim yazdı turlarında doğru tahmin sayısı. */
  dogruTahmin: number;
}

/** Final ödülleri. Her ödül tek kişiye; eşitlikte sıralamada önde olan alır, sıfırsa ödül verilmez. */
export function odulleriHesapla(istatistik: readonly OyuncuIstatistigi[]): Odul[] {
  const sirali = [...istatistik].sort((a, b) => b.puan - a.puan);
  const tanimlar: { alan: keyof Omit<OyuncuIstatistigi, "id">; baslik: string; aciklama: (n: number) => string; emoji: string }[] = [
    { alan: "puan", baslik: "Yolun Yıldızı", aciklama: (n) => `${n} puanla zirvede`, emoji: "🏆" },
    { alan: "oy", baslik: "Kalemşor", aciklama: (n) => `Cevaplarına ${n} oy geldi`, emoji: "✍️" },
    { alan: "rozet", baslik: "Herkesin Şüphelisi", aciklama: (n) => `${n} kez “bunu kesin o yapar” dendi`, emoji: "🕵️" },
    { alan: "kandirma", baslik: "Poker Yüzü", aciklama: (n) => `${n} kişiyi yanılttı`, emoji: "🃏" },
    { alan: "dogruTahmin", baslik: "Müneccim", aciklama: (n) => `${n} kez yazanı bildi`, emoji: "🔮" },
  ];
  const oduller: Odul[] = [];
  for (const t of tanimlar) {
    let en: OyuncuIstatistigi | undefined;
    for (const o of sirali) if (o[t.alan] > 0 && (!en || o[t.alan] > en[t.alan])) en = o;
    if (en) oduller.push({ baslik: t.baslik, aciklama: t.aciklama(en[t.alan]), emoji: t.emoji, oyuncuId: en.id });
  }
  return oduller;
}

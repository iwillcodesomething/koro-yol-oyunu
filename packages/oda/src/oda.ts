/**
 * Bir oyun odası: oyuncular, gruplar, faz geçişleri, zamanlayıcılar ve botlar.
 * Kurallar motorda (hikaye.ts, sarki.ts); oda akışı ve bağlantıları yönetir.
 */
import {
  bolumuCoz,
  bosIstatistik,
  doldur,
  EN_COK_DONGU,
  GOREV_PUANI,
  hakemKarari,
  hedefDagit,
  hedefMetni,
  hedefTuttuMu,
  karakterDagit,
  kazikYediMi,
  KURSU_PUAN,
  eslestir,
  odulleriHesapla,
  olaylariSirala,
  Rng,
  sahneSec,
  sanikSec,
  SARKI_PUAN,
  sarkiElTurleri,
  satirYaz,
  sonrakiSira,
  tersKoseleriSec,
  type CozulmusOlay,
  type Hedef,
  type Icerik,
  type OyuncuIstatistigi,
  type OyunKaydi,
  type Sahne,
  type Sarki,
  type SarkiTuru,
  type TersDurumu,
  type TersKoseId,
} from "@yol/motor";
import {
  AD_UZUNLUGU,
  EN_AZ_EL,
  EN_AZ_OYUNCU,
  EN_COK_EL,
  EN_COK_GRUP,
  EN_COK_OYUNCU,
  GRUPLAR,
  KELIME_UZUNLUGU,
  KISI_BASI_KELIME,
  KURSU_DINLEME_MS,
  VARSAYILAN_EL,
  type Ayarlar,
  type FinalGorunumu,
  type Hamle,
  type HakemOyu,
  type HikayeGorunumu,
  type HikayeSatiri,
  type OdaFazi,
  type OdaGorunumu,
  type SarkiGorunumu,
  type Yanit,
} from "@yol/protokol";
import { rastgeleKimlik } from "./kimlik";
import { kufurluMu } from "./kufur";

/** Hikâyedeki mırıldan molasında bilinen her şarkı için takıma. */
const MOLA_PUANI = 15;

export interface Sureler {
  tanismaMs: number;
  anonsMs: number;
  hamleMs: number;
  /** Pazarlık bölümünde hamleye eklenen süre. */
  pazarlikEkMs: number;
  acilisMs: number;
  kursuMs: number;
  kararMs: number;
  siraMs: number;
  hakemMs: number;
  mirildanMs: number;
  sarkiAcilisMs: number;
  botGecikmeMs: number;
  /** Mırıldanırken iki "Bildik" arası en az bu kadar geçmeli; arka arkaya basıp puan toplanmasın. */
  bildikAraMs?: number;
}

export const VARSAYILAN_SURELER: Sureler = {
  tanismaMs: 45_000,
  anonsMs: 4_000,
  hamleMs: 35_000,
  pazarlikEkMs: 20_000,
  acilisMs: 16_000,
  kursuMs: 30_000,
  kararMs: 4_500,
  siraMs: 15_000,
  hakemMs: 7_000,
  mirildanMs: 45_000,
  sarkiAcilisMs: 6_000,
  botGecikmeMs: 2_500,
  bildikAraMs: 2_500,
};

/** Odadaki toplam kendi kelimesi sınırı. */
export const EN_COK_OZEL_KELIME = 60;

interface OyuncuKaydi {
  id: string;
  ad: string;
  bot: boolean;
  bagli: boolean;
  emoji: string;
  grup: number;
  sira: number;
}

interface OzelKelime {
  kelime: string;
  ekleyen: string;
}

type KursuOyu = "inandik" | "inanmadik";

interface HikayeOyunu {
  sefer: string;
  bolumSayisi: number;
  sahneler: number[];
  tersler: TersKoseId[];
  karakterler: Map<string, { rol: string; huy: string }>;
  hedefler: Map<string, Hedef>;
  tanismaHazir: Set<string>;
  kayit: OyunKaydi;
  ozet: { bolum: number; yer: string; resim: string; metin: string }[];
  /** Son bölümde kazık yiyenler (intikam bölümü için). */
  sonKazikYiyenler: Set<string>;
}

interface Bolum {
  no: number;
  sahne: Sahne;
  ters: TersDurumu;
  tersYazi: { baslik: string; metin: string };
  kura?: Map<string, string>;
  hamleler: Map<string, { hedef: string; hamle: Hamle }>;
  olaylar?: CozulmusOlay[];
  satirlar?: HikayeSatiri[];
  kisisel?: Map<string, string[]>;
  kursu?: {
    sanik: string;
    b: string;
    soru: string;
    baslangic: number;
    oylar: Map<string, KursuOyu>;
    sonuc?: { inandi: boolean; metin: string };
  };
}

interface SarkiEli {
  tur: SarkiTuru;
  kelime?: string;
  sira?: number;
  ayakta: number[];
  dizeler: number[];
  /** Kelimede çözülen hamle sayısı (geçen ya da yanan). */
  hamle: number;
  takimSayisi: number;
  soyleyen?: string;
  hakemOylari: Record<string, HakemOyu>;
  sonOlay?: { metin: string; iyi: boolean; anahtar: number };
  mirildananlar: (string | undefined)[];
  sarkilar: (Sarki | undefined)[];
  bilinen: number[];
  /** Her takıma son şarkının gösterildiği an. */
  cekilen: number[];
  kazananlar?: number[];
}

const BOT_ADLARI = [
  "Bot Bülent", "Bot Selin", "Bot Nihat", "Bot Zerrin", "Bot Cemil", "Bot Füsun", "Bot Rıza", "Bot Leman",
  "Bot Halit", "Bot Nermin", "Bot Sabri", "Bot Gönül",
];

export class OdaHatasi extends Error {}

function metinTemizle(ham: unknown, enCok: number): string {
  if (typeof ham !== "string") return "";
  // eslint-disable-next-line no-control-regex -- görünmez kontrol karakterlerini bilerek siliyoruz
  return ham.replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, enCok).trim();
}

/** Adı temizler: boşlukları sadeleştirir, uzunluğu sınırlar, küfrü reddeder. */
export function adTemizle(hamAd: unknown): string {
  if (typeof hamAd !== "string") throw new OdaHatasi("Ad geçersiz");
  const ad = metinTemizle(hamAd, AD_UZUNLUGU);
  if (ad.length < 1) throw new OdaHatasi("Bir ad yaz");
  if (kufurluMu(ad)) throw new OdaHatasi("Bu ad olmaz, başka bir ad dene");
  return ad;
}

/** Lobide eklenen kelimeyi temizler. */
export function kelimeTemizle(ham: unknown): string {
  const kelime = metinTemizle(ham, KELIME_UZUNLUGU);
  if (kelime.length < 2) throw new OdaHatasi("Bir kelime yaz");
  if (kufurluMu(kelime, { hafifSerbest: true })) throw new OdaHatasi("Bu kelime olmaz");
  return kelime.charAt(0).toLocaleUpperCase("tr-TR") + kelime.slice(1);
}

const kelimeAnahtari = (k: string) => k.toLocaleLowerCase("tr-TR");

export class Oda {
  hostId: string;
  faz: OdaFazi = "lobi";
  ayarlar: Ayarlar = { mod: "hikaye", grupSayisi: 1, elSayisi: VARSAYILAN_EL };
  sonEtkinlik = Date.now();
  /** Yönetici bağlar: odadaki herkese kısa duyuru. */
  duyuru?: (metin: string) => void;

  private readonly oyuncular = new Map<string, OyuncuKaydi>();
  private readonly ozelKelimeler = new Map<string, OzelKelime>();
  private tohum = "";
  private elNo = 0;
  private elTurleri: ("hikaye" | SarkiTuru)[] = [];
  private hikaye?: HikayeOyunu;
  private bolum?: Bolum;
  private sarkiEli?: SarkiEli;
  private elPuanlari?: Record<string, number>;
  private final?: FinalGorunumu;
  private readonly istatistik = new Map<string, OyuncuIstatistigi>();
  private takimPuanlari: number[] = new Array<number>(EN_COK_GRUP).fill(0);
  private readonly kullanilanKelimeler = new Set<string>();
  private readonly kullanilanSahneler = new Set<number>();
  private readonly kullanilanSarkilar = new Set<string>();
  private bitis?: number;
  private sure?: number;
  private zamanlayici?: ReturnType<typeof setTimeout>;
  private botZamanlayicilari: ReturnType<typeof setTimeout>[] = [];
  private oyunSayaci = 0;
  private katilmaSayaci = 0;
  private olaySayaci = 0;

  constructor(
    readonly kod: string,
    hostId: string,
    hostAdi: string,
    private readonly icerik: Icerik,
    private readonly sureler: Sureler,
    private readonly degisti: (oda: Oda) => void,
  ) {
    this.hostId = hostId;
    this.oyuncuEkle(hostId, adTemizle(hostAdi), false);
  }

  // ---------- Oyuncular ----------

  oyuncuVarMi(id: string): boolean {
    return this.oyuncular.has(id);
  }

  bagliInsanVarMi(): boolean {
    return [...this.oyuncular.values()].some((o) => !o.bot && o.bagli);
  }

  oyuncuKimlikleri(): string[] {
    return [...this.oyuncular.keys()];
  }

  private enKucukGrup(): number {
    const sayilar = new Array<number>(this.ayarlar.grupSayisi).fill(0);
    for (const o of this.oyuncular.values()) if (o.grup < sayilar.length) sayilar[o.grup]! += 1;
    return sayilar.indexOf(Math.min(...sayilar));
  }

  private oyuncuEkle(id: string, ad: string, bot: boolean): void {
    const kullanilan = new Set([...this.oyuncular.values()].map((o) => o.emoji));
    const bos = this.icerik.emojiler.filter((e) => !kullanilan.has(e));
    const havuz = bos.length ? bos : this.icerik.emojiler;
    const emoji = havuz[Math.floor(Math.random() * havuz.length)] as string;
    const grup = this.oyuncular.size === 0 ? 0 : this.enKucukGrup();
    this.oyuncular.set(id, { id, ad, bot, bagli: true, emoji, grup, sira: this.katilmaSayaci++ });
    if (this.faz !== "lobi") {
      this.istatistik.set(id, bosIstatistik(id));
      this.gecKalanaKarakter(id);
    }
  }

  private essizAd(ad: string, haricId?: string): string {
    const adlar = new Set([...this.oyuncular.values()].filter((o) => o.id !== haricId).map((o) => o.ad.toLocaleLowerCase("tr-TR")));
    if (!adlar.has(ad.toLocaleLowerCase("tr-TR"))) return ad;
    for (let i = 2; i < 100; i++) {
      const aday = `${ad.slice(0, AD_UZUNLUGU - 2)} ${i}`;
      if (!adlar.has(aday.toLocaleLowerCase("tr-TR"))) return aday;
    }
    return `${ad.slice(0, AD_UZUNLUGU - 5)} ${rastgeleKimlik(2)}`;
  }

  /** Yeni oyuncu ekler ya da var olanı yeniden bağlar. Oyun sürerken gelen de katılır. */
  katil(id: string, hamAd: string): void {
    const mevcut = this.oyuncular.get(id);
    if (mevcut) {
      mevcut.bagli = true;
      if (this.faz === "lobi") mevcut.ad = this.essizAd(adTemizle(hamAd), id);
      this.dokun();
      return;
    }
    if (this.oyuncular.size >= EN_COK_OYUNCU) throw new OdaHatasi("Oda dolu");
    this.oyuncuEkle(id, this.essizAd(adTemizle(hamAd)), false);
    this.dokun();
  }

  baglantiKoptu(id: string): void {
    const o = this.oyuncular.get(id);
    if (!o) return;
    o.bagli = false;
    if (this.hostId === id) this.hostuDevret();
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  ayril(id: string): void {
    const o = this.oyuncular.get(id);
    if (!o) return;
    if (this.faz === "lobi") {
      this.oyuncular.delete(id);
      for (const [k, v] of this.ozelKelimeler) if (v.ekleyen === id) this.ozelKelimeler.delete(k);
    } else o.bagli = false;
    if (this.hostId === id) this.hostuDevret();
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private hostuDevret(): void {
    const aday = [...this.oyuncular.values()].find((o) => !o.bot && o.bagli && o.id !== this.hostId);
    if (aday) this.hostId = aday.id;
  }

  private hostMu(id: string): void {
    if (id !== this.hostId) throw new OdaHatasi("Bunu oda sahibi yapar");
  }

  // ---------- Lobi ----------

  ayarDegistir(id: string, yeni: Partial<Ayarlar>): void {
    this.hostMu(id);
    if (this.faz !== "lobi") return;
    if (yeni.mod === "hikaye" || yeni.mod === "sarki") this.ayarlar.mod = yeni.mod;
    if (typeof yeni.elSayisi === "number" && Number.isFinite(yeni.elSayisi)) {
      this.ayarlar.elSayisi = Math.min(EN_COK_EL, Math.max(EN_AZ_EL, Math.round(yeni.elSayisi)));
    }
    let grup = typeof yeni.grupSayisi === "number" && Number.isFinite(yeni.grupSayisi) ? Math.round(yeni.grupSayisi) : this.ayarlar.grupSayisi;
    const enAz = this.ayarlar.mod === "sarki" ? 2 : 1;
    grup = Math.min(EN_COK_GRUP, Math.max(enAz, grup));
    if (grup !== this.ayarlar.grupSayisi) {
      this.ayarlar.grupSayisi = grup;
      for (const o of [...this.oyuncular.values()].sort((a, b) => a.sira - b.sira)) {
        if (o.grup >= grup) o.grup = this.enKucukGrup();
      }
    }
    this.dokun();
  }

  grupSec(id: string, grup: unknown): void {
    const o = this.oyuncular.get(id);
    if (!o || this.faz !== "lobi") return;
    if (typeof grup !== "number" || !Number.isInteger(grup) || grup < 0 || grup >= this.ayarlar.grupSayisi) return;
    o.grup = grup;
    this.dokun();
  }

  /** Grupları karıştırıp eşitler. */
  karistir(id: string): void {
    this.hostMu(id);
    if (this.faz !== "lobi") return;
    this.gruplariEsitle(true);
    this.dokun();
  }

  private gruplariEsitle(karisik: boolean): void {
    const liste = [...this.oyuncular.values()];
    const sirali = karisik ? Rng.tohumdan(rastgeleKimlik(4)).karistir(liste) : liste.sort((a, b) => a.sira - b.sira);
    sirali.forEach((o, i) => (o.grup = i % this.ayarlar.grupSayisi));
  }

  kelimeEkle(id: string, ham: unknown): void {
    if (!this.oyuncular.has(id)) throw new OdaHatasi("Bu odada değilsin");
    if (this.faz !== "lobi") throw new OdaHatasi("Kelimeler oyun başlamadan eklenir");
    const kelime = kelimeTemizle(ham);
    const anahtar = kelimeAnahtari(kelime);
    if (this.ozelKelimeler.has(anahtar)) throw new OdaHatasi("Bu kelime zaten var");
    const benim = [...this.ozelKelimeler.values()].filter((k) => k.ekleyen === id).length;
    if (benim >= KISI_BASI_KELIME) throw new OdaHatasi(`En fazla ${KISI_BASI_KELIME} kelime ekleyebilirsin`);
    if (this.ozelKelimeler.size >= EN_COK_OZEL_KELIME) throw new OdaHatasi("Kelime kutusu doldu");
    this.ozelKelimeler.set(anahtar, { kelime, ekleyen: id });
    this.dokun();
  }

  kelimeSil(id: string, ham: unknown): void {
    if (typeof ham !== "string") return;
    const anahtar = kelimeAnahtari(ham.trim());
    const k = this.ozelKelimeler.get(anahtar);
    if (k && (k.ekleyen === id || id === this.hostId)) {
      this.ozelKelimeler.delete(anahtar);
      this.dokun();
    }
  }

  botEkle(id: string): void {
    this.hostMu(id);
    if (this.faz !== "lobi") return;
    if (this.oyuncular.size >= EN_COK_OYUNCU) throw new OdaHatasi("Oda dolu");
    const kullanilan = new Set([...this.oyuncular.values()].map((o) => o.ad));
    const ad = BOT_ADLARI.find((a) => !kullanilan.has(a)) ?? this.essizAd("Bot");
    this.oyuncuEkle(`bot-${rastgeleKimlik()}`, ad, true);
    this.dokun();
  }

  botCikar(id: string): void {
    this.hostMu(id);
    if (this.faz !== "lobi") return;
    const botlar = [...this.oyuncular.values()].filter((o) => o.bot);
    const son = botlar[botlar.length - 1];
    if (son) this.oyuncular.delete(son.id);
    this.dokun();
  }

  // ---------- Oyun akışı ----------

  private aktifler(): OyuncuKaydi[] {
    return [...this.oyuncular.values()].filter((o) => o.bot || o.bagli);
  }

  private grupUyeleri(grup: number): OyuncuKaydi[] {
    return this.aktifler()
      .filter((o) => o.grup === grup)
      .sort((a, b) => a.sira - b.sira);
  }

  private get sonEl(): boolean {
    return this.elNo === this.elTurleri.length - 1;
  }

  private get kat(): number {
    return this.sonEl ? 2 : 1;
  }

  baslat(id: string): void {
    this.hostMu(id);
    if (this.faz !== "lobi") throw new OdaHatasi("Oyun zaten başladı");
    if (this.oyuncular.size < EN_AZ_OYUNCU) throw new OdaHatasi(`En az ${EN_AZ_OYUNCU} kişi lazım (bot ekleyebilirsin)`);
    const { mod, grupSayisi } = this.ayarlar;
    if (grupSayisi > 1) {
      const bos = Array.from({ length: grupSayisi }, (_, g) => g).some((g) => this.grupUyeleri(g).length === 0);
      if (bos) {
        this.gruplariEsitle(false);
        this.duyuru?.("Boş takım vardı, takımları eşitledim");
      }
    }
    this.oyunSayaci++;
    this.tohum = `${this.kod}-${this.oyunSayaci}-${rastgeleKimlik(4)}`;
    this.istatistik.clear();
    for (const o of this.oyuncular.keys()) this.istatistik.set(o, bosIstatistik(o));
    this.takimPuanlari = new Array<number>(EN_COK_GRUP).fill(0);
    this.final = undefined;
    this.hikaye = undefined;
    this.bolum = undefined;
    if (mod === "sarki") {
      this.elTurleri = sarkiElTurleri(this.ayarlar.elSayisi);
      this.elBaslat(0);
      return;
    }
    this.elTurleri = this.hikayeElTurleri();
    this.hikayeKur();
    this.faz = "tanisma";
    this.zamanla(this.sureler.tanismaMs, () => this.tanismaBitti());
    this.botlarHazir();
    this.dokun();
  }

  /** Hikâye bölümleri; takımlıysa ortaya bir mırıldan molası girer. */
  private hikayeElTurleri(): ("hikaye" | SarkiTuru)[] {
    const n = this.ayarlar.elSayisi;
    const turler: ("hikaye" | SarkiTuru)[] = new Array<"hikaye">(n).fill("hikaye");
    if (this.ayarlar.grupSayisi > 1 && n >= 3) turler.splice(Math.ceil(n / 2), 0, "mirildan");
    return turler;
  }

  private elBaslat(i: number): void {
    this.botlariDurdur();
    this.bolum = undefined;
    this.sarkiEli = undefined;
    this.elPuanlari = undefined;
    if (i >= this.elTurleri.length) return this.bitir();
    this.elNo = i;
    const tur = this.elTurleri[i] as "hikaye" | SarkiTuru;
    const rng = Rng.tohumdan(`${this.tohum}/el${i}`);
    if (tur === "hikaye") this.bolumHazirla(rng);
    else this.sarkiEliHazirla(rng, tur);
    this.faz = "anons";
    this.zamanla(this.sureler.anonsMs, () => this.anonsBitti());
    this.dokun();
  }

  private anonsBitti(): void {
    if (this.faz !== "anons") return;
    if (this.bolum) {
      this.faz = "hamle";
      const ek = this.bolum.ters.id === "pazarlik" ? this.sureler.pazarlikEkMs : 0;
      this.zamanla(this.sureler.hamleMs + ek, () => this.bolumAcilis());
      this.botlarHamleYapsin();
    } else if (this.sarkiEli?.tur === "kelime") {
      this.siraBaslat();
      return;
    } else if (this.sarkiEli) {
      this.faz = "mirildan";
      this.zamanla(this.sureler.mirildanMs, () => this.mirildanBitti());
      this.botlarMirildansin();
    }
    this.dokun();
  }

  /** Oda sahibi bu fazı beklemeden bitirir. */
  gec(id: string): void {
    this.hostMu(id);
    switch (this.faz) {
      case "tanisma":
        return this.tanismaBitti();
      case "anons":
        return this.anonsBitti();
      case "hamle":
        return this.bolumAcilis();
      case "acilis":
        return this.bolum ? this.acilisBitti() : this.elBaslat(this.elNo + 1);
      case "kursu":
        return this.bolum?.kursu?.sonuc ? this.elBaslat(this.elNo + 1) : this.kursuSonucu();
      case "sira":
        return this.yandi(this.sarkiEli?.sira, "Süre doldu");
      case "hakem":
        return this.hakemSonucu();
      case "mirildan":
        return this.mirildanBitti();
      default:
    }
  }

  lobiyeDon(id: string): void {
    this.hostMu(id);
    if (this.faz === "lobi") return;
    this.zamanlayiciTemizle();
    this.botlariDurdur();
    this.hikaye = undefined;
    this.bolum = undefined;
    this.sarkiEli = undefined;
    this.final = undefined;
    this.elPuanlari = undefined;
    this.faz = "lobi";
    for (const o of [...this.oyuncular.values()]) if (!o.bot && !o.bagli) this.oyuncular.delete(o.id);
    this.dokun();
  }

  private puanEkle(id: string, p: number): void {
    const s = this.istatistik.get(id);
    if (s) s.puan += p;
    if (this.elPuanlari) this.elPuanlari[id] = (this.elPuanlari[id] ?? 0) + p;
  }

  private ista(id: string, f: (s: OyuncuIstatistigi) => void): void {
    const s = this.istatistik.get(id);
    if (s) f(s);
  }

  private adBul = (id: string): string => this.oyuncular.get(id)?.ad ?? "Biri";

  // ---------- Yol Hikâyesi ----------

  private hikayeKur(): void {
    const rng = Rng.tohumdan(`${this.tohum}/hikaye`);
    const kisiler = [...this.oyuncular.values()].sort((a, b) => a.sira - b.sira).map((o) => o.id);
    const n = this.ayarlar.elSayisi;
    const sahneler = sahneSec(rng.catal("sahne"), this.icerik.sahneler, n, this.kullanilanSahneler);
    for (const s of sahneler) this.kullanilanSahneler.add(s);
    if (this.kullanilanSahneler.size >= this.icerik.sahneler.length - n) this.kullanilanSahneler.clear();
    this.hikaye = {
      sefer: rng.catal("sefer").sec(this.icerik.hikaye.seferler),
      bolumSayisi: n,
      sahneler,
      tersler: tersKoseleriSec(rng.catal("ters"), n),
      karakterler: karakterDagit(rng.catal("rol"), kisiler, this.icerik.roller),
      hedefler: hedefDagit(rng.catal("hedef"), kisiler, n),
      tanismaHazir: new Set(),
      kayit: { hamleler: [], olaylar: [], kursuler: [] },
      ozet: [],
      sonKazikYiyenler: new Set(),
    };
  }

  /** Oyun sürerken gelen de bir unvan ve basit bir görev alır. */
  private gecKalanaKarakter(id: string): void {
    const h = this.hikaye;
    if (!h || h.karakterler.has(id)) return;
    const rng = Rng.tohumdan(`${this.tohum}/gec/${id}`);
    const kullanilan = new Set([...h.karakterler.values()].map((k) => k.rol));
    const bos = this.icerik.roller.filter((r) => !kullanilan.has(r.ad));
    const r = rng.sec(bos.length ? bos : this.icerik.roller);
    h.karakterler.set(id, { rol: r.ad, huy: r.huy });
    h.hedefler.set(id, { tur: rng.sec(["temiz", "ucKisi", "ihanet"] as const) });
  }

  /** Hikâyede oynayanlar: unvanı olan, bağlı ya da bot. */
  private oynayanlar(): OyuncuKaydi[] {
    const h = this.hikaye;
    if (!h) return [];
    return this.aktifler().filter((o) => h.karakterler.has(o.id));
  }

  hazir(id: string): void {
    const h = this.hikaye;
    if (this.faz !== "tanisma" || !h || !h.karakterler.has(id)) return;
    h.tanismaHazir.add(id);
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private tanismaBitti(): void {
    if (this.faz !== "tanisma") return;
    this.elBaslat(0);
  }

  private bolumNo(): number {
    return this.elTurleri.slice(0, this.elNo).filter((t) => t === "hikaye").length;
  }

  private bolumHazirla(rng: Rng): void {
    const h = this.hikaye;
    if (!h) return;
    const no = this.bolumNo();
    const sahne = this.icerik.sahneler[h.sahneler[no % h.sahneler.length]!]!;
    let id = h.tersler[no] ?? "pazarlik";
    if (id === "intikam" && h.sonKazikYiyenler.size === 0) id = "cifteKazik";
    const oynayanlar = this.oynayanlar().map((o) => o.id);
    const ters: TersDurumu = { id };
    if (id === "yildiz") ters.yildiz = rng.catal("yildiz").sec(oynayanlar);
    if (id === "intikam") ters.intikamcilar = new Set(h.sonKazikYiyenler);
    const sablon = this.icerik.hikaye.tersler[id];
    const adlar = { y: ters.yildiz ? this.adBul(ters.yildiz) : "biri" };
    this.bolum = {
      no,
      sahne,
      ters,
      tersYazi: { baslik: doldur(sablon.baslik, adlar), metin: doldur(sablon.metin, adlar) },
      ...(id === "kura" ? { kura: eslestir(rng.catal("kura"), oynayanlar) } : {}),
      hamleler: new Map(),
    };
  }

  hamle(id: string, hedef: unknown, hamle: unknown): void {
    const b = this.bolum;
    const h = this.hikaye;
    if (this.faz !== "hamle" || !b || !h) throw new OdaHatasi("Hamle süresi bitti");
    if (!h.karakterler.has(id)) throw new OdaHatasi("Bu bölümü izliyorsun");
    if (hamle !== "iyilik" && hamle !== "kazik" && hamle !== "ortak") throw new OdaHatasi("Bunu seçemezsin");
    if (typeof hedef !== "string" || hedef === id || !h.karakterler.has(hedef) || !this.oyuncular.has(hedef)) throw new OdaHatasi("Bunu seçemezsin");
    const kura = b.kura?.get(id);
    if (kura && hedef !== kura) throw new OdaHatasi("Bu bölüm hedefini kura seçti");
    b.hamleler.set(id, { hedef, hamle });
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private bolumAcilis(): void {
    const b = this.bolum;
    const h = this.hikaye;
    if (this.faz !== "hamle" || !b || !h) return;
    this.botlariDurdur();
    const rng = Rng.tohumdan(`${this.tohum}/acilis${b.no}`);
    const hamleler = [...b.hamleler].map(([a, x]) => ({ a, b: x.hedef, hamle: x.hamle }));
    const olaylar = bolumuCoz(hamleler, b.ters, this.kat);
    b.olaylar = olaylar;
    h.kayit.hamleler.push(hamleler);
    h.kayit.olaylar.push(olaylar);
    this.elPuanlari = {};
    for (const o of olaylar) for (const [kim, p] of Object.entries(o.puanlar)) this.puanEkle(kim, p);
    for (const m of hamleler) {
      if (m.hamle === "kazik") this.ista(m.a, (s) => s.kazikAtti++);
      else this.ista(m.a, (s) => s.iyilikYapti++);
    }
    h.sonKazikYiyenler = new Set();
    for (const o of olaylar) {
      if (o.tur === "ihanet") this.ista(o.a, (s) => s.ihanetEtti++);
      for (const kim of [o.a, o.b]) {
        if (kazikYediMi(o, kim)) {
          this.ista(kim, (s) => s.kazikYedi++);
          h.sonKazikYiyenler.add(kim);
        }
      }
    }
    // Satırlar: her olay bir kez yazılır; öne çıkanlar herkese, kalanlar sahiplerine.
    const sirali = olaylariSirala(olaylar);
    const kullanilan = new Set<string>();
    const metinler = new Map<CozulmusOlay, string>(sirali.map((o) => [o, satirYaz(rng.catal(`${o.a}${o.b}`), this.icerik, b.sahne, o, this.adBul, kullanilan)]));
    const oneCikan = Math.min(sirali.length, Math.max(2, Math.min(4, Math.ceil(this.oynayanlar().length / 3))));
    b.satirlar = sirali.slice(0, oneCikan).map((o) => ({
      metin: metinler.get(o)!,
      tur: o.tur,
      kisiler: [o.a, o.b, ...(o.c ? [o.c] : [])],
      puanlar: o.puanlar,
    }));
    const ozel = [...this.ozelKelimeler.values()].filter((k) => !this.kullanilanKelimeler.has(k.kelime));
    if (ozel.length && rng.zar(0.75)) {
      const k = rng.sec(ozel);
      this.kullanilanKelimeler.add(k.kelime);
      const yer = Math.min(b.satirlar.length, 1 + rng.tamsayi(Math.max(1, b.satirlar.length)));
      b.satirlar.splice(yer, 0, { metin: doldur(rng.sec(this.icerik.hikaye.ozel), { o: k.kelime }), tur: "ozel", kisiler: [], puanlar: {} });
    }
    b.kisisel = new Map();
    for (const o of sirali) {
      for (const kim of [o.a, o.b, o.c]) {
        if (!kim) continue;
        const liste = b.kisisel.get(kim) ?? [];
        if (liste.length < 3) liste.push(metinler.get(o)!);
        b.kisisel.set(kim, liste);
      }
    }
    if (sirali[0]) h.ozet.push({ bolum: b.no + 1, yer: b.sahne.yer, resim: b.sahne.resim, metin: metinler.get(sirali[0])! });
    const sanik = sanikSec(rng.catal("sanik"), olaylar);
    if (sanik) {
      b.kursu = {
        ...sanik,
        soru: doldur(rng.catal("soru").sec(this.icerik.hikaye.kursu), { s: this.adBul(sanik.sanik), b: this.adBul(sanik.b) }),
        baslangic: 0,
        oylar: new Map(),
      };
    }
    this.faz = "acilis";
    this.zamanla(this.sureler.acilisMs, () => this.acilisBitti());
    this.dokun();
  }

  private acilisBitti(): void {
    const b = this.bolum;
    if (this.faz !== "acilis" || !b) return;
    const k = b.kursu;
    if (!k || !this.oyuncular.get(k.sanik)) return this.elBaslat(this.elNo + 1);
    k.baslangic = Date.now();
    this.faz = "kursu";
    this.zamanla(this.sureler.kursuMs, () => this.kursuSonucu());
    this.botlarKursudeOylasin();
    this.dokun();
  }

  private kursuculer(): OyuncuKaydi[] {
    const k = this.bolum?.kursu;
    return k ? this.oynayanlar().filter((o) => o.id !== k.sanik) : [];
  }

  kursuOyu(id: string, oy: unknown): void {
    const k = this.bolum?.kursu;
    if (this.faz !== "kursu" || !k || k.sonuc || id === k.sanik || !this.hikaye?.karakterler.has(id)) return;
    if (oy !== "inandik" && oy !== "inanmadik") return;
    k.oylar.set(id, oy);
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private kursuSayimi(): { inandik: number; inanmadik: number } {
    const oylar = [...(this.bolum?.kursu?.oylar.values() ?? [])];
    return { inandik: oylar.filter((x) => x === "inandik").length, inanmadik: oylar.filter((x) => x === "inanmadik").length };
  }

  private kursuSonucu(): void {
    const b = this.bolum;
    const k = b?.kursu;
    if (this.faz !== "kursu" || !b || !k || k.sonuc) return;
    this.botlariDurdur();
    const { inandik, inanmadik } = this.kursuSayimi();
    const inandi = inandik >= inanmadik;
    const rng = Rng.tohumdan(`${this.tohum}/karar${b.no}`);
    const metin = doldur(rng.sec(this.icerik.hikaye.kursuSonuc[inandi ? "inandi" : "inanmadi"]), { s: this.adBul(k.sanik), b: this.adBul(k.b) });
    k.sonuc = { inandi, metin };
    this.elPuanlari ??= {};
    this.puanEkle(k.sanik, (inandi ? KURSU_PUAN.inandi : KURSU_PUAN.inanmadi) * this.kat);
    if (inandi) this.ista(k.sanik, (s) => s.ikna++);
    this.hikaye?.kayit.kursuler.push({ sanik: k.sanik, inandi });
    this.zamanla(this.sureler.kararMs, () => this.elBaslat(this.elNo + 1));
    this.dokun();
  }

  // ---------- Şarkı Savaşı ----------

  private sarkiEliHazirla(rng: Rng, tur: SarkiTuru): void {
    const takimSayisi = this.ayarlar.grupSayisi;
    const ayakta = Array.from({ length: takimSayisi }, (_, g) => g).filter((g) => this.grupUyeleri(g).length > 0);
    const el: SarkiEli = {
      tur,
      ayakta,
      dizeler: new Array<number>(takimSayisi).fill(0),
      hamle: 0,
      takimSayisi,
      hakemOylari: {},
      mirildananlar: new Array<string | undefined>(takimSayisi).fill(undefined),
      sarkilar: new Array<Sarki | undefined>(takimSayisi).fill(undefined),
      bilinen: new Array<number>(takimSayisi).fill(0),
      cekilen: new Array<number>(takimSayisi).fill(Date.now()),
    };
    if (tur === "kelime") {
      const taze = this.icerik.sarkiKelimeleri.filter((k) => !this.kullanilanKelimeler.has(k));
      el.kelime = rng.sec(taze.length ? taze : this.icerik.sarkiKelimeleri);
      this.kullanilanKelimeler.add(el.kelime);
      const sarkiEliNo = this.elTurleri.slice(0, this.elNo).filter((t) => t === "kelime").length;
      el.sira = ayakta[sarkiEliNo % Math.max(1, ayakta.length)];
    } else {
      for (const g of ayakta) {
        const uyeler = this.grupUyeleri(g);
        el.mirildananlar[g] = uyeler[this.elNo % uyeler.length]?.id;
        el.sarkilar[g] = this.sarkiCek(rng.catal(`s${g}`));
      }
    }
    this.sarkiEli = el;
  }

  private sarkiCek(rng: Rng): Sarki {
    const anahtar = (s: Sarki) => `${s.ad}/${s.sanatci}`;
    let taze = this.icerik.sarkilar.filter((s) => !this.kullanilanSarkilar.has(anahtar(s)));
    if (!taze.length) {
      this.kullanilanSarkilar.clear();
      taze = [...this.icerik.sarkilar];
    }
    const s = rng.sec(taze);
    this.kullanilanSarkilar.add(anahtar(s));
    return s;
  }

  private olay(metin: string, iyi: boolean): void {
    if (this.sarkiEli) this.sarkiEli.sonOlay = { metin, iyi, anahtar: ++this.olaySayaci };
  }

  private siraBaslat(): void {
    const el = this.sarkiEli;
    if (!el || el.sira === undefined) return this.kelimeBitti();
    el.soyleyen = undefined;
    el.hakemOylari = {};
    this.faz = "sira";
    this.zamanla(this.sureler.siraMs, () => this.yandi(el.sira, "Süre doldu"));
    this.botlarSoylesin();
    this.dokun();
  }

  soyledik(id: string): void {
    const el = this.sarkiEli;
    const o = this.oyuncular.get(id);
    if (this.faz !== "sira" || !el || !o || o.grup !== el.sira) return;
    el.soyleyen = id;
    el.hakemOylari = {};
    this.faz = "hakem";
    if (this.hakemler().length === 0) return this.hakemSonucu();
    this.zamanla(this.sureler.hakemMs, () => this.hakemSonucu());
    this.botlarHakemlikEtsin();
    this.dokun();
  }

  private hakemler(): OyuncuKaydi[] {
    const el = this.sarkiEli;
    return el ? this.aktifler().filter((o) => o.grup !== el.sira && o.grup < el.takimSayisi) : [];
  }

  hakem(id: string, oy: unknown): void {
    const el = this.sarkiEli;
    const o = this.oyuncular.get(id);
    if (this.faz !== "hakem" || !el || !o || o.grup === el.sira) return;
    if (oy !== "evet" && oy !== "hayir") return;
    el.hakemOylari[id] = oy;
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private hakemSayimi(): { evet: number; hayir: number } {
    const oylar = Object.values(this.sarkiEli?.hakemOylari ?? {});
    return { evet: oylar.filter((x) => x === "evet").length, hayir: oylar.filter((x) => x === "hayir").length };
  }

  private hakemSonucu(): void {
    const el = this.sarkiEli;
    if (this.faz !== "hakem" || !el || el.sira === undefined) return;
    this.botlariDurdur();
    const { evet, hayir } = this.hakemSayimi();
    if (!hakemKarari(evet, hayir)) return this.yandi(el.sira, "Hakemler saymadı");
    const takim = el.sira;
    el.dizeler[takim] = (el.dizeler[takim] ?? 0) + 1;
    this.takimPuanlari[takim]! += SARKI_PUAN.dize * this.kat;
    if (el.soyleyen) {
      this.ista(el.soyleyen, (s) => s.dize++);
      this.puanEkle(el.soyleyen, SARKI_PUAN.solist * this.kat);
    }
    this.olay(`${GRUPLAR[takim]?.cogul ?? "Takım"} geçti`, true);
    el.hamle++;
    this.siraIlerlet(takim);
  }

  private yandi(takim: number | undefined, neden: string): void {
    const el = this.sarkiEli;
    if (!el || takim === undefined || (this.faz !== "sira" && this.faz !== "hakem")) return;
    this.botlariDurdur();
    el.ayakta = el.ayakta.filter((t) => t !== takim);
    el.hamle++;
    this.olay(`${GRUPLAR[takim]?.cogul ?? "Takım"} yandı. ${neden}`, false);
    if (el.ayakta.length <= 1) return this.kelimeBitti();
    this.siraIlerlet(takim);
  }

  private siraIlerlet(onceki: number): void {
    const el = this.sarkiEli;
    if (!el) return;
    if (el.ayakta.length <= 1 || el.hamle >= EN_COK_DONGU * el.takimSayisi) return this.kelimeBitti();
    el.sira = sonrakiSira(el.ayakta, onceki, el.takimSayisi);
    this.siraBaslat();
  }

  private kelimeBitti(): void {
    const el = this.sarkiEli;
    if (!el) return;
    this.botlariDurdur();
    el.kazananlar = [...el.ayakta];
    el.sira = undefined;
    const pay = el.kazananlar.length ? Math.round(SARKI_PUAN.kelime / el.kazananlar.length) : 0;
    for (const t of el.kazananlar) this.takimPuanlari[t]! += pay * this.kat;
    this.sarkiAcilis();
  }

  bildi(id: string, bildi: unknown): void {
    const el = this.sarkiEli;
    const o = this.oyuncular.get(id);
    if (this.faz !== "mirildan" || !el || !o || el.mirildananlar[o.grup] !== id) return;
    const g = o.grup;
    if (bildi === true && Date.now() - (el.cekilen[g] ?? 0) < (this.sureler.bildikAraMs ?? 0)) return;
    if (bildi === true) {
      el.bilinen[g] = (el.bilinen[g] ?? 0) + 1;
      this.ista(id, (s) => s.mirildandi++);
      if (this.ayarlar.mod === "hikaye") {
        // Hikâyede mola tatlı bir ara: hikâye puanlarını ezmesin diye az puan, yalnız takıma.
        this.takimPuanlari[g]! += MOLA_PUANI;
      } else {
        this.takimPuanlari[g]! += SARKI_PUAN.bildi * this.kat;
        this.puanEkle(id, SARKI_PUAN.mirildanan * this.kat);
      }
      this.olay(`${GRUPLAR[g]?.cogul ?? "Takım"} bildi`, true);
    }
    el.sarkilar[g] = this.sarkiCek(Rng.tohumdan(`${this.tohum}/m${this.elNo}/${g}/${++this.olaySayaci}`));
    el.cekilen[g] = Date.now();
    this.dokun();
  }

  private mirildanBitti(): void {
    const el = this.sarkiEli;
    if (this.faz !== "mirildan" || !el) return;
    const enCok = Math.max(0, ...el.bilinen);
    el.kazananlar = enCok > 0 ? el.ayakta.filter((t) => el.bilinen[t] === enCok) : [];
    this.sarkiAcilis();
  }

  private sarkiAcilis(): void {
    this.faz = "acilis";
    this.zamanla(this.sureler.sarkiAcilisMs, () => this.elBaslat(this.elNo + 1));
    this.dokun();
  }

  // ---------- Final ----------

  /** Takım puanı: hikâyede üyelerin toplamı ve mola puanı, Şarkı Savaşı'nda takımın kendi puanı. */
  private takimToplamlari(): number[] {
    const g = this.ayarlar.grupSayisi;
    const t = this.takimPuanlari.slice(0, g);
    if (this.ayarlar.mod === "hikaye") {
      for (const o of this.oyuncular.values()) if (o.grup < g) t[o.grup]! += this.istatistik.get(o.id)?.puan ?? 0;
    }
    return t;
  }

  private bitir(): void {
    this.zamanlayiciTemizle();
    this.botlariDurdur();
    const mod = this.ayarlar.mod;
    const h = this.hikaye;
    let gorevler: FinalGorunumu["gorevler"];
    if (mod === "hikaye" && h) {
      gorevler = [...h.hedefler]
        .filter(([id]) => this.oyuncular.has(id))
        .map(([id, hd]) => {
          const tamam = hedefTuttuMu(id, hd, h.kayit);
          if (tamam) {
            this.puanEkle(id, GOREV_PUANI);
            this.ista(id, (s) => s.gorev++);
          }
          return { oyuncuId: id, metin: hedefMetni(this.icerik, hd, this.adBul), tamam };
        })
        .sort((a, b) => Number(b.tamam) - Number(a.tamam));
    }
    const ist = [...this.istatistik.values()].filter((s) => this.oyuncular.has(s.id));
    const siralama = [...ist].sort((a, b) => b.puan - a.puan).map((s) => s.id);
    const toplam = this.takimToplamlari();
    const takimSiralama =
      this.ayarlar.grupSayisi > 1 ? Array.from({ length: this.ayarlar.grupSayisi }, (_, g) => g).sort((a, b) => (toplam[b] ?? 0) - (toplam[a] ?? 0)) : [];
    this.final = { mod, siralama, takimSiralama, oduller: odulleriHesapla(mod, ist) };
    if (gorevler) this.final.gorevler = gorevler;
    if (mod === "hikaye" && h) {
      const rng = Rng.tohumdan(`${this.tohum}/final`);
      const enCok = (alan: keyof OyuncuIstatistigi) => {
        const s = [...ist].sort((a, b) => (b[alan] as number) - (a[alan] as number))[0];
        return s ? this.adBul(s.id) : "Biri";
      };
      this.final.manset = doldur(rng.sec(this.icerik.hikaye.manset), { k: enCok("kazikAtti"), m: enCok("iyilikYapti"), v: enCok("kazikYedi") });
      this.final.ozet = h.ozet;
    }
    this.faz = "final";
    this.dokun();
  }

  // ---------- Botlar ----------

  private botGecikmesi(kat = 1): number {
    return this.sureler.botGecikmeMs * kat * (0.4 + Math.random() * 1.2);
  }

  private botIs(gecikme: number, is: () => void): void {
    this.botZamanlayicilari.push(setTimeout(is, gecikme));
  }

  private botlarHazir(): void {
    for (const o of this.oynayanlar()) {
      if (!o.bot) continue;
      this.botIs(this.botGecikmesi(), () => this.hazir(o.id));
    }
  }

  /** Bot görevine uygun oynar, yoksa rastgele. */
  private botlarHamleYapsin(): void {
    const b = this.bolum;
    const h = this.hikaye;
    if (!b || !h) return;
    const no = b.no;
    for (const o of this.oynayanlar()) {
      if (!o.bot) continue;
      this.botIs(this.botGecikmesi(2), () => {
        if (this.faz !== "hamle" || this.bolum?.no !== no) return;
        const digerleri = this.oynayanlar().filter((x) => x.id !== o.id);
        if (!digerleri.length) return;
        const hd = h.hedefler.get(o.id);
        let hedef = b.kura?.get(o.id) ?? digerleri[Math.floor(Math.random() * digerleri.length)]!.id;
        let hamle: Hamle = (["iyilik", "iyilik", "kazik", "kazik", "ortak"] as const)[Math.floor(Math.random() * 5)]!;
        if (hd?.x && !b.kura && Math.random() < 0.7) {
          hedef = hd.x;
          hamle = hd.tur === "kazikAt" ? "kazik" : hd.tur === "ittifak" ? "ortak" : hd.tur === "kazikYe" ? "iyilik" : "iyilik";
        }
        try {
          this.hamle(o.id, hedef, hamle);
        } catch {
          /* hedef ayrılmış olabilir */
        }
      });
    }
  }

  private botlarKursudeOylasin(): void {
    for (const o of this.kursuculer()) {
      if (!o.bot) continue;
      this.botIs(KURSU_DINLEME_MS + this.botGecikmesi(), () => this.kursuOyu(o.id, Math.random() < 0.5 ? "inandik" : "inanmadik"));
    }
  }

  private botlarSoylesin(): void {
    const el = this.sarkiEli;
    if (!el || el.sira === undefined) return;
    const uyeler = this.grupUyeleri(el.sira);
    // İnsanlı takımda "Söyledik"e insanlar basar; yalnız botlardan oluşan takım kendi başına söyler.
    if (uyeler.some((o) => !o.bot)) return;
    const bot = uyeler[0];
    if (!bot || Math.random() > 0.85) return;
    const sira = el.sira;
    this.botIs(this.botGecikmesi(), () => this.faz === "sira" && el.sira === sira && this.soyledik(bot.id));
  }

  private botlarHakemlikEtsin(): void {
    for (const o of this.hakemler()) {
      if (!o.bot) continue;
      this.botIs(this.botGecikmesi(0.6), () => this.faz === "hakem" && this.hakem(o.id, Math.random() < 0.85 ? "evet" : "hayir"));
    }
  }

  private botlarMirildansin(): void {
    const el = this.sarkiEli;
    if (!el) return;
    for (const id of el.mirildananlar) {
      const o = id ? this.oyuncular.get(id) : undefined;
      if (!o?.bot) continue;
      const dongu = () => {
        if (this.faz !== "mirildan") return;
        this.bildi(o.id, Math.random() < 0.6);
        this.botIs(this.botGecikmesi(5), dongu);
      };
      this.botIs(this.botGecikmesi(5), dongu);
    }
  }

  private botlariDurdur(): void {
    for (const t of this.botZamanlayicilari) clearTimeout(t);
    this.botZamanlayicilari = [];
  }

  // ---------- Yardımcılar ----------

  private fazdaTamam(id: string): boolean {
    const h = this.hikaye;
    if (this.faz === "tanisma") return Boolean(h?.tanismaHazir.has(id));
    if (this.faz === "hamle") return Boolean(this.bolum?.hamleler.has(id));
    if (this.faz === "kursu") return Boolean(this.bolum?.kursu?.oylar.has(id));
    if (this.faz === "hakem") return Boolean(this.sarkiEli?.hakemOylari[id]);
    return false;
  }

  /** Herkes yaptıysa süreyi beklemeden ilerler. */
  private ilerlemeyiKontrolEt(): void {
    const herkes = (liste: OyuncuKaydi[]) => liste.length > 0 && liste.every((o) => this.fazdaTamam(o.id));
    switch (this.faz) {
      case "tanisma":
        if (herkes(this.oynayanlar())) this.tanismaBitti();
        return;
      case "hamle":
        if (herkes(this.oynayanlar())) this.bolumAcilis();
        return;
      case "kursu": {
        const k = this.bolum?.kursu;
        if (!k || k.sonuc || !herkes(this.kursuculer())) return;
        const gecen = Date.now() - k.baslangic;
        if (gecen >= KURSU_DINLEME_MS) this.kursuSonucu();
        else this.zamanla(KURSU_DINLEME_MS - gecen, () => this.kursuSonucu());
        return;
      }
      case "hakem":
        if (herkes(this.hakemler())) this.hakemSonucu();
        return;
      default:
    }
  }

  private zamanla(ms: number, is: () => void): void {
    this.zamanlayiciTemizle();
    this.sure = ms;
    this.bitis = Date.now() + ms;
    this.zamanlayici = setTimeout(is, ms);
  }

  private zamanlayiciTemizle(): void {
    if (this.zamanlayici) clearTimeout(this.zamanlayici);
    this.zamanlayici = undefined;
    this.bitis = undefined;
    this.sure = undefined;
  }

  kapat(): void {
    this.zamanlayiciTemizle();
    this.botlariDurdur();
  }

  private dokun(): void {
    this.sonEtkinlik = Date.now();
    this.degisti(this);
  }

  // ---------- Görünüm ----------

  private hikayeGorunumu(id: string): HikayeGorunumu | undefined {
    const h = this.hikaye;
    if (!h || this.faz === "final") return undefined;
    const b = this.faz === "tanisma" ? undefined : this.bolum;
    const g: HikayeGorunumu = { sefer: h.sefer, bolum: b ? b.no + 1 : 0, toplam: h.bolumSayisi };
    const k = h.karakterler.get(id);
    if (k) g.karakter = k;
    const hd = h.hedefler.get(id);
    if (hd) g.hedef = hedefMetni(this.icerik, hd, this.adBul);
    if (!b) return g;
    const s = b.sahne;
    g.sahne = { yer: s.yer, resim: s.resim, olay: s.olay, secenekler: { iyilik: s.iyilik, kazik: s.kazik, ortak: s.ortak } };
    g.tersKose = { id: b.ters.id, ...b.tersYazi };
    if (b.ters.yildiz) g.yildiz = b.ters.yildiz;
    const kura = b.kura?.get(id);
    if (kura) g.kura = kura;
    const benim = b.hamleler.get(id);
    if (benim) g.benimHamlem = benim;
    if (this.faz === "acilis" || this.faz === "kursu") {
      if (b.satirlar) g.satirlar = b.satirlar;
      g.benimSatirlarim = b.kisisel?.get(id) ?? [];
      if (b.ters.id === "ifsa") g.tumHamleler = [...b.hamleler].map(([a, x]) => ({ a, b: x.hedef, hamle: x.hamle }));
    }
    if (this.faz === "kursu" && b.kursu) {
      const ku = b.kursu;
      g.kursu = { sanik: ku.sanik, soru: ku.soru, ...this.kursuSayimi(), toplam: this.kursuculer().length };
      const oy = ku.oylar.get(id);
      if (oy) g.kursu.oyum = oy;
      if (ku.sonuc) g.kursu.sonuc = ku.sonuc;
    }
    return g;
  }

  private sarkiGorunumu(id: string): SarkiGorunumu | undefined {
    const el = this.sarkiEli;
    if (!el) return undefined;
    const grup = this.oyuncular.get(id)?.grup ?? -1;
    const g: SarkiGorunumu = {
      tur: el.tur,
      ayakta: el.ayakta,
      dizeler: el.dizeler,
      dongu: Math.floor(el.hamle / Math.max(1, el.takimSayisi)) + 1,
      bilinen: el.bilinen,
    };
    if (el.kelime && this.faz !== "anons") g.kelime = el.kelime;
    if (el.sira !== undefined) g.sira = el.sira;
    if (el.sonOlay) g.sonOlay = el.sonOlay;
    if (this.faz === "hakem") {
      g.hakemim = grup !== el.sira && grup >= 0 && grup < el.takimSayisi;
      const oyum = el.hakemOylari[id];
      if (oyum) g.hakemOyum = oyum;
      g.hakem = { ...this.hakemSayimi(), toplam: this.hakemler().length };
    }
    if (el.tur === "mirildan") {
      const m = el.mirildananlar[grup];
      if (m) g.mirildanan = m;
      const s = el.sarkilar[grup];
      if (m === id && s && this.faz === "mirildan") g.sarki = s;
    }
    if (this.faz === "acilis" && el.kazananlar) g.kazananlar = el.kazananlar;
    return g;
  }

  /** Bir oyuncuya özel görünüm: gizli kelime ve şarkı yalnız sahibine gider. */
  gorunum(oyuncuId: string): OdaGorunumu {
    const ben = this.oyuncular.get(oyuncuId);
    const oyunda = this.faz !== "lobi";
    const g: OdaGorunumu = {
      kod: this.kod,
      faz: this.faz,
      ayarlar: { ...this.ayarlar },
      oyuncular: [...this.oyuncular.values()]
        .sort((a, b) => a.sira - b.sira)
        .map((o) => ({
          id: o.id,
          ad: o.ad,
          bagli: o.bagli,
          bot: o.bot,
          host: o.id === this.hostId,
          puan: oyunda ? (this.istatistik.get(o.id)?.puan ?? 0) : 0,
          emoji: o.emoji,
          grup: o.grup,
          ...(this.hikaye?.karakterler.get(o.id) ? { rol: this.hikaye.karakterler.get(o.id)!.rol } : {}),
          tamam: this.fazdaTamam(o.id),
        })),
      ben: { id: oyuncuId, ad: ben?.ad ?? "", host: oyuncuId === this.hostId, grup: ben?.grup ?? 0 },
      takimPuanlari: this.takimToplamlari(),
      ozelKelimeSayisi: this.ozelKelimeler.size,
      benimKelimelerim: [...this.ozelKelimeler.values()].filter((k) => k.ekleyen === oyuncuId).map((k) => k.kelime),
    };
    if (this.bitis) {
      g.kalanMs = Math.max(0, this.bitis - Date.now());
      g.sureMs = this.sure;
    }
    if (oyunda && this.faz !== "final" && this.faz !== "tanisma") {
      const tur = this.elTurleri[this.elNo] ?? "hikaye";
      g.el = { no: this.elNo + 1, toplam: this.elTurleri.length, ikiKat: this.sonEl, mod: this.ayarlar.mod, tur };
    }
    const hikaye = this.hikayeGorunumu(oyuncuId);
    if (hikaye) g.hikaye = hikaye;
    const sarki = this.sarkiGorunumu(oyuncuId);
    if (sarki) g.sarki = sarki;
    if (this.faz === "acilis" && this.elPuanlari) g.elPuanlari = this.elPuanlari;
    if (this.faz === "final" && this.final) g.final = this.final;
    return g;
  }
}

/** Bir oda işlemini çalıştırır, hataları kullanıcıya gösterilebilir yanıta çevirir. */
export function guvenli(is: () => void): Yanit {
  try {
    is();
    return { tamam: true };
  } catch (e) {
    if (e instanceof OdaHatasi) return { tamam: false, hata: e.message };
    console.error(e);
    return { tamam: false, hata: "Bir şey ters gitti" };
  }
}

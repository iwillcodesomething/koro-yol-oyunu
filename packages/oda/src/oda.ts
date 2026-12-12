/**
 * Bir oyun odası: oyuncular, gruplar, faz geçişleri, zamanlayıcılar ve botlar.
 * Kurallar motorda (hain.ts, sarki.ts); oda akışı ve bağlantıları yönetir.
 */
import {
  bosIstatistik,
  EN_COK_DONGU,
  hainEliKur,
  hainOylariniSay,
  hainPuanla,
  hakemKarari,
  masalariKur,
  odulleriHesapla,
  Rng,
  SARKI_PUAN,
  sarkiElTurleri,
  sonrakiSira,
  type HainMasaPlani,
  type HainSayimi,
  type Icerik,
  type OyuncuIstatistigi,
  type OzelKelime,
  type Sarki,
  type SarkiTuru,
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
  VARSAYILAN_EL,
  type Ayarlar,
  type FinalGorunumu,
  type HainGorunumu,
  type HainMasaSonucu,
  type HakemOyu,
  type OdaFazi,
  type OdaGorunumu,
  type SarkiGorunumu,
  type Yanit,
} from "@yol/protokol";
import { rastgeleKimlik } from "./kimlik";
import { kufurluMu } from "./kufur";

export interface Sureler {
  anonsMs: number;
  kartMs: number;
  ipucuMs: number;
  oyMs: number;
  tahminMs: number;
  acilisMs: number;
  siraMs: number;
  hakemMs: number;
  mirildanMs: number;
  sarkiAcilisMs: number;
  botGecikmeMs: number;
}

export const VARSAYILAN_SURELER: Sureler = {
  anonsMs: 3_500,
  kartMs: 20_000,
  ipucuMs: 100_000,
  oyMs: 25_000,
  tahminMs: 20_000,
  acilisMs: 10_000,
  siraMs: 15_000,
  hakemMs: 7_000,
  mirildanMs: 45_000,
  sarkiAcilisMs: 6_000,
  botGecikmeMs: 2_500,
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

interface HainEli {
  masalar: HainMasaPlani[];
  /** Oyuncu → masa sırası. Elin ortasında gelenler burada yok (izler). */
  masaNo: Map<string, number>;
  hazir: Set<string>;
  oylar: Record<string, string>;
  sayimlar?: HainSayimi[];
  tahminler: Record<string, string>;
  sonuclar?: HainMasaSonucu[];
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
  ayarlar: Ayarlar = { mod: "hain", grupSayisi: 1, elSayisi: VARSAYILAN_EL };
  sonEtkinlik = Date.now();
  /** Yönetici bağlar: odadaki herkese kısa duyuru. */
  duyuru?: (metin: string) => void;

  private readonly oyuncular = new Map<string, OyuncuKaydi>();
  private readonly ozelKelimeler = new Map<string, OzelKelime>();
  private tohum = "";
  private elNo = 0;
  private elTurleri: ("hain" | SarkiTuru)[] = [];
  private hainEli?: HainEli;
  private sarkiEli?: SarkiEli;
  private elPuanlari?: Record<string, number>;
  private final?: FinalGorunumu;
  private readonly istatistik = new Map<string, OyuncuIstatistigi>();
  private takimPuanlari: number[] = new Array<number>(EN_COK_GRUP).fill(0);
  private readonly kullanilanKelimeler = new Set<string>();
  /** Bu oyunda hain olmuş kişiler; herkes bir kez olunca baştan. */
  private readonly hainOlanlar = new Set<string>();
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
    if (this.faz !== "lobi") this.istatistik.set(id, bosIstatistik(id));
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
    if (yeni.mod === "hain" || yeni.mod === "sarki") this.ayarlar.mod = yeni.mod;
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
    if (mod === "sarki") {
      const bos = Array.from({ length: grupSayisi }, (_, g) => g).some((g) => this.grupUyeleri(g).length === 0);
      if (bos) {
        this.gruplariEsitle(false);
        this.duyuru?.("Boş takım vardı, takımları eşitledim");
      }
    }
    this.oyunSayaci++;
    this.tohum = `${this.kod}-${this.oyunSayaci}-${rastgeleKimlik(4)}`;
    this.istatistik.clear();
    this.hainOlanlar.clear();
    for (const o of this.oyuncular.keys()) this.istatistik.set(o, bosIstatistik(o));
    this.takimPuanlari = new Array<number>(EN_COK_GRUP).fill(0);
    this.final = undefined;
    this.elTurleri = mod === "hain" ? new Array<"hain">(this.ayarlar.elSayisi).fill("hain") : sarkiElTurleri(this.ayarlar.elSayisi);
    this.elBaslat(0);
  }

  private elBaslat(i: number): void {
    this.botlariDurdur();
    this.hainEli = undefined;
    this.sarkiEli = undefined;
    this.elPuanlari = undefined;
    if (i >= this.elTurleri.length) return this.bitir();
    this.elNo = i;
    const tur = this.elTurleri[i] as "hain" | SarkiTuru;
    const rng = Rng.tohumdan(`${this.tohum}/el${i}`);
    if (tur === "hain") this.hainEliHazirla(rng);
    else this.sarkiEliHazirla(rng, tur);
    this.faz = "anons";
    this.zamanla(this.sureler.anonsMs, () => this.anonsBitti());
    this.dokun();
  }

  private anonsBitti(): void {
    if (this.faz !== "anons") return;
    if (this.hainEli) {
      this.faz = "kart";
      this.zamanla(this.sureler.kartMs, () => this.ipucuBaslat());
      this.botlarHazir(1);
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
      case "anons":
        return this.anonsBitti();
      case "kart":
        return this.ipucuBaslat();
      case "ipucu":
        return this.oyBaslat();
      case "oy":
        return this.oylariSay();
      case "tahmin":
        return this.hainAcilis();
      case "acilis":
        return this.elBaslat(this.elNo + 1);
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
    this.hainEli = undefined;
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

  // ---------- Hain Kim ----------

  private hainEliHazirla(rng: Rng): void {
    const gruplar = Array.from({ length: this.ayarlar.grupSayisi }, (_, g) => this.grupUyeleri(g).map((o) => o.id));
    const masalar = masalariKur(gruplar);
    if (masalar.length < gruplar.filter((g) => g.length > 0).length) this.duyuru?.("Kalabalık az olan masalar birleşti");
    if (masalar.flat().every((id) => this.hainOlanlar.has(id))) this.hainOlanlar.clear();
    const planlar = hainEliKur(
      rng,
      masalar,
      this.icerik,
      [...this.ozelKelimeler.values()],
      this.kullanilanKelimeler,
      this.hainOlanlar,
    );
    for (const p of planlar) {
      this.kullanilanKelimeler.add(p.kelime);
      for (const h of p.hainler) this.hainOlanlar.add(h);
    }
    const masaNo = new Map<string, number>();
    planlar.forEach((p, i) => p.sira.forEach((id) => masaNo.set(id, i)));
    this.hainEli = { masalar: planlar, masaNo, hazir: new Set(), oylar: {}, tahminler: {} };
  }

  /** Bu elde oynayan aktif oyuncular. */
  private eldekiler(): OyuncuKaydi[] {
    const el = this.hainEli;
    if (!el) return [];
    return this.aktifler().filter((o) => el.masaNo.has(o.id));
  }

  hazir(id: string): void {
    const el = this.hainEli;
    if (!el || !el.masaNo.has(id) || (this.faz !== "kart" && this.faz !== "ipucu")) return;
    el.hazir.add(id);
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private ipucuBaslat(): void {
    if (this.faz !== "kart" || !this.hainEli) return;
    this.hainEli.hazir.clear();
    this.faz = "ipucu";
    this.zamanla(this.sureler.ipucuMs, () => this.oyBaslat());
    this.botlarHazir(4);
    this.dokun();
  }

  private oyBaslat(): void {
    if (this.faz !== "ipucu" || !this.hainEli) return;
    this.faz = "oy";
    this.zamanla(this.sureler.oyMs, () => this.oylariSay());
    this.botlarOylasin();
    this.dokun();
  }

  oy(id: string, secim: unknown): void {
    const el = this.hainEli;
    if (this.faz !== "oy" || !el) throw new OdaHatasi("Oylama bitti");
    const masa = el.masaNo.get(id);
    if (masa === undefined) throw new OdaHatasi("Bu eli izliyorsun");
    if (typeof secim !== "string" || secim === id || el.masaNo.get(secim) !== masa) throw new OdaHatasi("Bunu seçemezsin");
    el.oylar[id] = secim;
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private oylariSay(): void {
    const el = this.hainEli;
    if (this.faz !== "oy" || !el) return;
    this.botlariDurdur();
    el.sayimlar = el.masalar.map((m) => hainOylariniSay(m, el.oylar));
    if (el.sayimlar.some((s) => s.yakalananlar.length > 0)) {
      this.faz = "tahmin";
      this.zamanla(this.sureler.tahminMs, () => this.hainAcilis());
      this.botlarTahminEtsin();
      this.dokun();
      this.ilerlemeyiKontrolEt();
    } else this.hainAcilis();
  }

  private yakalananMi(id: string): boolean {
    const el = this.hainEli;
    const masa = el?.masaNo.get(id);
    return masa !== undefined && Boolean(el?.sayimlar?.[masa]?.yakalananlar.includes(id));
  }

  tahmin(id: string, ham: unknown): void {
    const el = this.hainEli;
    if (this.faz !== "tahmin" || !el) throw new OdaHatasi("Tahmin süresi bitti");
    if (!this.yakalananMi(id)) throw new OdaHatasi("Tahmini yakalanan hain yapar");
    const masa = el.masalar[el.masaNo.get(id) as number] as HainMasaPlani;
    if (typeof ham !== "string" || !masa.secenekler.includes(ham)) throw new OdaHatasi("Bunu seçemezsin");
    if (el.tahminler[id] !== undefined) throw new OdaHatasi("Tahminini yaptın");
    el.tahminler[id] = ham;
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private hainAcilis(): void {
    const el = this.hainEli;
    if ((this.faz !== "oy" && this.faz !== "tahmin") || !el) return;
    this.botlariDurdur();
    el.sayimlar ??= el.masalar.map((m) => hainOylariniSay(m, el.oylar));
    this.elPuanlari = {};
    el.sonuclar = el.masalar.map((m, i) => {
      const sayim = el.sayimlar![i] as HainSayimi;
      const { sonuc, puanlar } = hainPuanla(i, m, sayim, el.oylar, el.tahminler, this.sonEl);
      for (const [id, p] of Object.entries(puanlar)) this.puanEkle(id, p);
      for (const h of m.hainler) {
        if (sayim.yakalananlar.includes(h)) this.ista(h, (s) => s.hainYakalandi++);
        else this.ista(h, (s) => s.hainKacti++);
        if (sonuc.tahminler[h]?.dogru) this.ista(h, (s) => s.tahminDogru++);
      }
      for (const s of sayim.suclananlar) this.ista(s, (x) => x.suclandi++);
      for (const id of m.sira) {
        const hedef = el.oylar[id];
        if (!m.hainler.includes(id) && hedef && m.hainler.includes(hedef)) this.ista(id, (s) => s.dogruOy++);
      }
      return sonuc;
    });
    this.faz = "acilis";
    this.zamanla(this.sureler.acilisMs, () => this.elBaslat(this.elNo + 1));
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
    if (bildi === true) {
      el.bilinen[g] = (el.bilinen[g] ?? 0) + 1;
      this.takimPuanlari[g]! += SARKI_PUAN.bildi * this.kat;
      this.ista(id, (s) => s.mirildandi++);
      this.puanEkle(id, SARKI_PUAN.mirildanan * this.kat);
      this.olay(`${GRUPLAR[g]?.cogul ?? "Takım"} bildi`, true);
    }
    el.sarkilar[g] = this.sarkiCek(Rng.tohumdan(`${this.tohum}/m${this.elNo}/${g}/${++this.olaySayaci}`));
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

  private bitir(): void {
    this.zamanlayiciTemizle();
    this.botlariDurdur();
    const ist = [...this.istatistik.values()].filter((s) => this.oyuncular.has(s.id));
    const siralama = [...ist].sort((a, b) => b.puan - a.puan).map((s) => s.id);
    const mod = this.ayarlar.mod;
    const takimSiralama =
      mod === "sarki"
        ? Array.from({ length: this.ayarlar.grupSayisi }, (_, g) => g).sort((a, b) => (this.takimPuanlari[b] ?? 0) - (this.takimPuanlari[a] ?? 0))
        : [];
    this.final = { mod, siralama, takimSiralama, oduller: odulleriHesapla(mod, ist) };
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

  private botlarHazir(kat: number): void {
    const faz = this.faz;
    for (const o of this.eldekiler()) {
      if (!o.bot) continue;
      this.botIs(this.botGecikmesi(kat), () => this.faz === faz && this.hazir(o.id));
    }
  }

  private botlarOylasin(): void {
    const el = this.hainEli;
    if (!el) return;
    for (const o of this.eldekiler()) {
      if (!o.bot) continue;
      this.botIs(this.botGecikmesi(), () => {
        if (this.faz !== "oy" || el.oylar[o.id]) return;
        const masa = el.masalar[el.masaNo.get(o.id) as number] as HainMasaPlani;
        const digerleri = masa.sira.filter((x) => x !== o.id);
        const hainim = masa.hainler.includes(o.id);
        const hainler = digerleri.filter((x) => masa.hainler.includes(x));
        const havuz = !hainim && hainler.length && Math.random() < 0.5 ? hainler : digerleri.filter((x) => !hainim || !masa.hainler.includes(x));
        const secim = havuz[Math.floor(Math.random() * havuz.length)];
        if (secim) this.oy(o.id, secim);
      });
    }
  }

  private botlarTahminEtsin(): void {
    const el = this.hainEli;
    if (!el) return;
    for (const o of this.eldekiler()) {
      if (!o.bot || !this.yakalananMi(o.id)) continue;
      this.botIs(this.botGecikmesi(), () => {
        if (this.faz !== "tahmin" || el.tahminler[o.id] !== undefined) return;
        const masa = el.masalar[el.masaNo.get(o.id) as number] as HainMasaPlani;
        const secim = Math.random() < 0.3 ? masa.kelime : masa.secenekler[Math.floor(Math.random() * masa.secenekler.length)];
        if (secim) this.tahmin(o.id, secim);
      });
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
    const el = this.hainEli;
    if (el) {
      if (this.faz === "kart" || this.faz === "ipucu") return el.hazir.has(id);
      if (this.faz === "oy") return Boolean(el.oylar[id]);
      if (this.faz === "tahmin") return el.tahminler[id] !== undefined;
    }
    if (this.faz === "hakem") return Boolean(this.sarkiEli?.hakemOylari[id]);
    return false;
  }

  /** Herkes yaptıysa süreyi beklemeden ilerler. */
  private ilerlemeyiKontrolEt(): void {
    const herkes = (liste: OyuncuKaydi[]) => liste.length > 0 && liste.every((o) => this.fazdaTamam(o.id));
    switch (this.faz) {
      case "kart":
        if (herkes(this.eldekiler())) this.ipucuBaslat();
        return;
      case "ipucu":
        if (herkes(this.eldekiler())) this.oyBaslat();
        return;
      case "oy":
        if (herkes(this.eldekiler())) this.oylariSay();
        return;
      case "tahmin":
        if (herkes(this.eldekiler().filter((o) => this.yakalananMi(o.id)))) this.hainAcilis();
        return;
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

  private hainGorunumu(id: string): HainGorunumu | undefined {
    const el = this.hainEli;
    if (!el || this.faz === "anons") return undefined;
    const masaNo = el.masaNo.get(id);
    const sonuclar = this.faz === "acilis" ? el.sonuclar : undefined;
    if (masaNo === undefined) {
      return { masa: this.oyuncular.get(id)?.grup ?? 0, sira: [], rol: "izleyici", kategori: "", hainSayisi: 0, ...(sonuclar ? { sonuclar } : {}) };
    }
    const masa = el.masalar[masaNo] as HainMasaPlani;
    const hain = masa.hainler.includes(id);
    const g: HainGorunumu = {
      masa: masaNo,
      sira: masa.sira,
      rol: hain ? "hain" : "koylu",
      kategori: masa.kategori,
      hainSayisi: masa.hainler.length,
    };
    if (!hain) g.kelime = masa.kelime;
    if (el.oylar[id]) g.benimOyum = el.oylar[id];
    if (this.faz === "tahmin" && this.yakalananMi(id)) {
      g.tahminEdiyor = true;
      g.tahminSecenekleri = masa.secenekler;
    }
    if (el.tahminler[id] !== undefined) g.benimTahminim = el.tahminler[id];
    if (sonuclar) g.sonuclar = sonuclar;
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
          tamam: this.fazdaTamam(o.id),
        })),
      ben: { id: oyuncuId, ad: ben?.ad ?? "", host: oyuncuId === this.hostId, grup: ben?.grup ?? 0 },
      takimPuanlari: this.takimPuanlari.slice(0, this.ayarlar.grupSayisi),
      ozelKelimeSayisi: this.ozelKelimeler.size,
      benimKelimelerim: [...this.ozelKelimeler.values()].filter((k) => k.ekleyen === oyuncuId).map((k) => k.kelime),
    };
    if (this.bitis) {
      g.kalanMs = Math.max(0, this.bitis - Date.now());
      g.sureMs = this.sure;
    }
    if (oyunda && this.faz !== "final") {
      const tur = this.elTurleri[this.elNo] ?? "hain";
      g.el = { no: this.elNo + 1, toplam: this.elTurleri.length, ikiKat: this.sonEl, mod: this.ayarlar.mod, tur };
    }
    const hain = this.hainGorunumu(oyuncuId);
    if (hain) g.hain = hain;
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

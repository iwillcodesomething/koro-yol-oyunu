/**
 * Bir oyun odası: oyuncular, gruplar, faz geçişleri, zamanlayıcılar ve botlar.
 * Kurallar motorda (hikaye.ts, sarki.ts); oda akışı ve bağlantıları yönetir.
 */
import {
  bosIstatistik,
  doldur,
  durakPlani,
  EN_COK_DONGU,
  esyaSec,
  girisSec,
  hakemKarari,
  hamleSecenekleri,
  herkesSonucu,
  kaptanSec,
  kimSonucu,
  odulleriHesapla,
  Rng,
  SARKI_PUAN,
  sarkiElTurleri,
  siralaSonucu,
  sonrakiSira,
  soruSec,
  soruTurPlani,
  type Durak,
  type Icerik,
  type OyuncuIstatistigi,
  type Sarki,
  type SarkiTuru,
  type Soru,
  type SoruSonucu,
} from "@yol/motor";
import {
  AD_UZUNLUGU,
  CEVAP_UZUNLUGU,
  DURAK,
  EN_AZ_OYUNCU,
  EN_COK_GRUP,
  EN_COK_OYUNCU,
  GRUPLAR,
  OTOBUS_KAPASITESI,
  SARKI_EL,
  type Ayarlar,
  type FinalGorunumu,
  type HakemOyu,
  type HikayeGorunumu,
  type HikayeSayfasi,
  type OdaFazi,
  type OdaGorunumu,
  type SarkiGorunumu,
  type SoruTuru,
  type Yanit,
} from "@yol/protokol";
import { rastgeleKimlik } from "./kimlik";
import { kufurluMu } from "./kufur";

export interface Sureler {
  tanismaMs: number;
  /** Soruda kaptanın cevabı, tahminler ve oylar için. */
  soruMs: number;
  /** Açılışta yıldızın hamlesini seçmesi için. */
  acilisMs: number;
  /** Hamle seçildikten sonra satırın ekranda kalması. */
  hamleSonMs: number;
  anonsMs: number;
  siraMs: number;
  hakemMs: number;
  mirildanMs: number;
  sarkiAcilisMs: number;
  botGecikmeMs: number;
  /** Mırıldanırken iki "Bildik" arası en az bu kadar geçmeli; arka arkaya basıp puan toplanmasın. */
  bildikAraMs?: number;
}

export const VARSAYILAN_SURELER: Sureler = {
  tanismaMs: 60_000,
  soruMs: 60_000,
  acilisMs: 40_000,
  hamleSonMs: 9_000,
  anonsMs: 4_000,
  siraMs: 15_000,
  hakemMs: 7_000,
  mirildanMs: 45_000,
  sarkiAcilisMs: 6_000,
  botGecikmeMs: 2_500,
  bildikAraMs: 2_500,
};

interface OyuncuKaydi {
  id: string;
  ad: string;
  bot: boolean;
  bagli: boolean;
  emoji: string;
  grup: number;
  sira: number;
}

interface HikayeOyunu {
  duraklar: number[];
  turler: SoruTuru[];
  tanismaSorusu: string;
  /** Tanışma cevapları: herkesin eşyası. */
  esyalar: Map<string, string>;
  cevapVerdi: Set<string>;
  /** Oyuncu → otobüs. */
  uyeler: Map<string, number>;
  kaptanSayac: Map<string, number>;
  sonKaptan: Map<number, string>;
  /** Otobüs → sonraki kaptan adayı (son yıldız). */
  aday: Map<number, string>;
  sayfalar: Map<number, HikayeSayfasi[]>;
}

interface GrupDuragi {
  grup: number;
  uyeler: string[];
  tur: SoruTuru;
  soru: Soru;
  kaptan?: string;
  secimler: Map<string, string[]>;
  sonuc?: SoruSonucu & { yildiz: string; satir: string; tahminler: Record<string, string> };
  secenekler?: number[];
  hamle?: { metin: string; satir: string; kisi?: string };
  sonrakiKaptan?: string;
}

interface DurakDurumu {
  no: number;
  durak: Durak;
  giris: string;
  gruplar: GrupDuragi[];
  /** Bütün hamleler seçildi, satır okunuyor. */
  bitti: boolean;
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
  return ham.replace(/[\u0000-\u001f<>{}]/g, "").replace(/\s+/g, " ").trim().slice(0, enCok).trim();
}

/** Adı temizler: boşlukları sadeleştirir, uzunluğu sınırlar, küfrü reddeder. */
export function adTemizle(hamAd: unknown): string {
  if (typeof hamAd !== "string") throw new OdaHatasi("Ad geçersiz");
  const ad = metinTemizle(hamAd, AD_UZUNLUGU);
  if (ad.length < 1) throw new OdaHatasi("Bir ad yaz");
  if (kufurluMu(ad)) throw new OdaHatasi("Bu ad olmaz, başka bir ad dene");
  return ad;
}

/**
 * Tanışma cevabını temizler. Cevap cümlenin ortasına girer ("çantasından {e} çıkardı"),
 * o yüzden sondaki noktalama atılır ve "Nota defteri" gibi yazılmışsa ilk harf küçülür.
 * Boşsa boş döner.
 */
export function cevapTemizle(ham: unknown): string {
  let m = metinTemizle(ham, CEVAP_UZUNLUGU).replace(/[.!?,;:]+$/, "").trim();
  if (!m) return "";
  if (kufurluMu(m, { hafifSerbest: true })) throw new OdaHatasi("Bu olmaz, başka bir şey yaz");
  const ilk = m.charAt(0);
  const ikinci = m.charAt(1);
  if (ilk !== ilk.toLocaleLowerCase("tr-TR") && ikinci && ikinci === ikinci.toLocaleLowerCase("tr-TR") && ikinci !== ikinci.toLocaleUpperCase("tr-TR")) {
    m = ilk.toLocaleLowerCase("tr-TR") + m.slice(1);
  }
  return m;
}

export class Oda {
  hostId: string;
  faz: OdaFazi = "lobi";
  ayarlar: Ayarlar = { mod: "hikaye", grupSayisi: 1, elSayisi: DURAK.varsayilan };
  sonEtkinlik = Date.now();
  /** Yönetici bağlar: odadaki herkese kısa duyuru. */
  duyuru?: (metin: string) => void;

  private readonly oyuncular = new Map<string, OyuncuKaydi>();
  private tohum = "";
  private elNo = 0;
  private elTurleri: SarkiTuru[] = [];
  private hikaye?: HikayeOyunu;
  private durakDurumu?: DurakDurumu;
  private sarkiEli?: SarkiEli;
  private elPuanlari?: Record<string, number>;
  private final?: FinalGorunumu;
  private finalHikayeler = new Map<number, HikayeSayfasi[]>();
  private readonly istatistik = new Map<string, OyuncuIstatistigi>();
  private takimPuanlari: number[] = new Array<number>(EN_COK_GRUP).fill(0);
  private readonly kullanilanKelimeler = new Set<string>();
  private readonly kullanilanDuraklar = new Set<string>();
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
      this.gecKalanHikayeye(id);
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
    if ((yeni.mod === "hikaye" || yeni.mod === "sarki") && yeni.mod !== this.ayarlar.mod) {
      this.ayarlar.mod = yeni.mod;
      this.ayarlar.elSayisi = yeni.mod === "hikaye" ? DURAK.varsayilan : SARKI_EL.varsayilan;
      if (yeni.grupSayisi === undefined) yeni = { ...yeni, grupSayisi: yeni.mod === "hikaye" ? 1 : Math.max(2, this.ayarlar.grupSayisi) };
    }
    if (typeof yeni.elSayisi === "number" && Number.isFinite(yeni.elSayisi)) {
      const s = this.ayarlar.mod === "hikaye" ? DURAK : SARKI_EL;
      this.ayarlar.elSayisi = Math.min(s.enCok, Math.max(s.enAz, Math.round(yeni.elSayisi)));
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

  private get kat(): number {
    if (this.ayarlar.mod === "hikaye") {
      const d = this.durakDurumu;
      return d && this.hikaye && d.no === this.hikaye.duraklar.length - 1 ? 2 : 1;
    }
    return this.elNo === this.elTurleri.length - 1 ? 2 : 1;
  }

  baslat(id: string): void {
    this.hostMu(id);
    if (this.faz !== "lobi") throw new OdaHatasi("Oyun zaten başladı");
    if (this.oyuncular.size < EN_AZ_OYUNCU) throw new OdaHatasi(`En az ${EN_AZ_OYUNCU} kişi lazım (bot ekleyebilirsin)`);
    const n = this.oyuncular.size;
    if (this.ayarlar.mod === "hikaye") {
      // Kalabalıkta otobüslere bölünür: her otobüste en fazla 12, en az 3 kişi.
      const istenen = Math.max(this.ayarlar.grupSayisi, Math.ceil(n / OTOBUS_KAPASITESI));
      const grup = Math.max(1, Math.min(EN_COK_GRUP, istenen, Math.floor(n / EN_AZ_OYUNCU)));
      if (grup !== this.ayarlar.grupSayisi) {
        this.ayarlar.grupSayisi = grup;
        this.gruplariEsitle(true);
        if (grup > 1) this.duyuru?.(`Kalabalıksınız, ${grup} otobüse ayırdım`);
      }
    }
    const g = this.ayarlar.grupSayisi;
    if (g > 1) {
      const enAz = this.ayarlar.mod === "hikaye" ? EN_AZ_OYUNCU : 1;
      if (Array.from({ length: g }, (_, i) => i).some((i) => this.grupUyeleri(i).length < enAz)) {
        this.gruplariEsitle(false);
        this.duyuru?.(this.ayarlar.mod === "hikaye" ? "Otobüsleri eşitledim" : "Boş takım vardı, takımları eşitledim");
      }
    }
    this.oyunSayaci++;
    this.tohum = `${this.kod}-${this.oyunSayaci}-${rastgeleKimlik(4)}`;
    this.istatistik.clear();
    for (const o of this.oyuncular.keys()) this.istatistik.set(o, bosIstatistik(o));
    this.takimPuanlari = new Array<number>(EN_COK_GRUP).fill(0);
    this.final = undefined;
    this.finalHikayeler = new Map();
    this.hikaye = undefined;
    this.durakDurumu = undefined;
    this.sarkiEli = undefined;
    if (this.ayarlar.mod === "sarki") {
      this.elTurleri = sarkiElTurleri(this.ayarlar.elSayisi);
      this.elBaslat(0);
      return;
    }
    this.hikayeKur();
    this.faz = "tanisma";
    this.zamanla(this.sureler.tanismaMs, () => this.tanismaBitti());
    this.botlarCevaplasin();
    this.dokun();
  }

  /** Oda sahibi bu fazı beklemeden bitirir. */
  gec(id: string): void {
    this.hostMu(id);
    switch (this.faz) {
      case "tanisma":
        return this.tanismaBitti();
      case "soru":
        return this.soruBitti();
      case "acilis":
        if (this.durakDurumu) return this.durakDurumu.bitti ? this.durakBaslat(this.durakDurumu.no + 1) : this.acilisZamani();
        return this.elBaslat(this.elNo + 1);
      case "anons":
        return this.anonsBitti();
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
    this.durakDurumu = undefined;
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
    const g = this.ayarlar.grupSayisi;
    const uyeler = new Map([...this.oyuncular.values()].map((o) => [o.id, Math.min(o.grup, g - 1)] as const));
    for (const o of this.oyuncular.values()) o.grup = uyeler.get(o.id)!;
    const boylar = Array.from({ length: g }, (_, i) => [...uyeler.values()].filter((x) => x === i).length);
    const adet = this.ayarlar.elSayisi;
    const duraklar = durakPlani(rng.catal("durak"), this.icerik.duraklar, adet, this.kullanilanDuraklar);
    for (const i of duraklar) this.kullanilanDuraklar.add(this.icerik.duraklar[i]!.id);
    if (this.kullanilanDuraklar.size >= this.icerik.duraklar.length - adet) this.kullanilanDuraklar.clear();
    this.hikaye = {
      duraklar,
      turler: soruTurPlani(rng.catal("tur"), duraklar.length, Math.min(...boylar)),
      tanismaSorusu: rng.catal("tanisma").sec(this.icerik.tanisma.sorular),
      esyalar: new Map(),
      cevapVerdi: new Set(),
      uyeler,
      kaptanSayac: new Map(),
      sonKaptan: new Map(),
      aday: new Map(),
      sayfalar: new Map(),
    };
  }

  /** Oyun sürerken gelen en küçük otobüse biner; sonraki duraktan itibaren oynar. */
  private gecKalanHikayeye(id: string): void {
    const h = this.hikaye;
    const o = this.oyuncular.get(id);
    if (!h || !o || h.uyeler.has(id)) return;
    const boylar = Array.from({ length: this.ayarlar.grupSayisi }, (_, i) => this.grupUyeleri(i).length);
    o.grup = boylar.indexOf(Math.min(...boylar));
    h.uyeler.set(id, o.grup);
    h.esyalar.set(id, esyaSec(Rng.tohumdan(`${this.tohum}/gec/${id}`), this.icerik, new Set(h.esyalar.values())));
  }

  /** Hikâyede oynayanlar: bağlı ya da bot. */
  private oynayanlar(): OyuncuKaydi[] {
    const h = this.hikaye;
    return h ? this.aktifler().filter((o) => h.uyeler.has(o.id)) : [];
  }

  cevap(id: string, ham: unknown): void {
    const h = this.hikaye;
    if (this.faz !== "tanisma" || !h || !h.uyeler.has(id)) throw new OdaHatasi("Tanışma bitti");
    const metin = cevapTemizle(ham);
    if (metin) h.esyalar.set(id, metin);
    else h.esyalar.delete(id);
    h.cevapVerdi.add(id);
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private tanismaBitti(): void {
    const h = this.hikaye;
    if (this.faz !== "tanisma" || !h) return;
    const rng = Rng.tohumdan(`${this.tohum}/esya`);
    for (const id of h.uyeler.keys()) {
      if (!h.esyalar.has(id)) h.esyalar.set(id, esyaSec(rng.catal(id), this.icerik, new Set(h.esyalar.values())));
    }
    this.durakBaslat(0);
  }

  private durakBaslat(no: number): void {
    const h = this.hikaye;
    this.botlariDurdur();
    if (!h) return;
    if (no >= h.duraklar.length) return this.bitir();
    const rng = Rng.tohumdan(`${this.tohum}/durak${no}`);
    const durak = this.icerik.duraklar[h.duraklar[no]!]!;
    const ortakTur = h.turler[no] ?? "kim";
    const ortakSoru = soruSec(rng.catal("soru"), durak, ortakTur);
    const gruplar: GrupDuragi[] = [];
    for (let g = 0; g < this.ayarlar.grupSayisi; g++) {
      const uyeler = this.oynayanlar()
        .filter((o) => h.uyeler.get(o.id) === g)
        .sort((a, b) => a.sira - b.sira)
        .map((o) => o.id);
      if (uyeler.length < 2) continue;
      let tur = ortakTur;
      if (tur === "sirala" && uyeler.length < 4) tur = "kim";
      if (tur === "kim" && uyeler.length < 3) tur = "herkes";
      const soru = tur === ortakTur ? ortakSoru : soruSec(rng.catal(`soru${g}`), durak, tur);
      const gd: GrupDuragi = { grup: g, uyeler, tur, soru, secimler: new Map() };
      if (tur !== "herkes") {
        const planli = h.aday.get(g);
        const kaptan = kaptanSec(rng.catal(`kaptan${g}`), uyeler, planli, h.kaptanSayac, h.sonKaptan.get(g));
        if (kaptan) {
          gd.kaptan = kaptan;
          h.kaptanSayac.set(kaptan, (h.kaptanSayac.get(kaptan) ?? 0) + 1);
          h.sonKaptan.set(g, kaptan);
        }
      }
      gruplar.push(gd);
    }
    this.durakDurumu = { no, durak, giris: girisSec(rng.catal("giris"), durak), gruplar, bitti: false };
    this.elPuanlari = undefined;
    this.faz = "soru";
    this.zamanla(this.sureler.soruMs, () => this.soruBitti());
    this.botlarSecsin();
    this.dokun();
  }

  private grupDuragi(id: string): GrupDuragi | undefined {
    return this.durakDurumu?.gruplar.find((g) => g.uyeler.includes(id));
  }

  /** Bu soruda bu oyuncunun seçebileceği kişiler. */
  private adaylar(gd: GrupDuragi, id: string): string[] {
    if (gd.tur === "herkes") return gd.uyeler.filter((x) => x !== id);
    return gd.uyeler.filter((x) => x !== gd.kaptan);
  }

  sec(id: string, ham: unknown): void {
    const gd = this.grupDuragi(id);
    if (this.faz !== "soru" || !gd) throw new OdaHatasi("Seçim süresi bitti");
    if (!Array.isArray(ham) || !ham.every((x) => typeof x === "string")) throw new OdaHatasi("Bunu seçemezsin");
    const kisiler = ham as string[];
    const adaylar = this.adaylar(gd, id);
    const gereken = id === gd.kaptan && gd.tur === "sirala" ? Math.min(3, adaylar.length) : 1;
    if (kisiler.length !== gereken || new Set(kisiler).size !== kisiler.length || !kisiler.every((k) => adaylar.includes(k))) {
      throw new OdaHatasi(gereken > 1 ? `${gereken} kişi seç` : "Bunu seçemezsin");
    }
    gd.secimler.set(id, [...kisiler]);
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private soruBitti(): void {
    const d = this.durakDurumu;
    const h = this.hikaye;
    if (this.faz !== "soru" || !d || !h) return;
    this.botlariDurdur();
    const rng = Rng.tohumdan(`${this.tohum}/sonuc${d.no}`);
    this.elPuanlari = {};
    for (const gd of d.gruplar) {
      const r = rng.catal(`g${gd.grup}`);
      const tahminler = new Map([...gd.secimler].filter(([id]) => id !== gd.kaptan).map(([id, s]) => [id, s[0]!] as const));
      let sonuc: SoruSonucu;
      if (gd.tur === "herkes") {
        sonuc = herkesSonucu(r.catal("oy"), tahminler, this.kat);
      } else {
        const kaptan = gd.kaptan!;
        const adaylar = this.adaylar(gd, kaptan);
        // Kaptan cevaplamadıysa oyun onun yerine seçer.
        const secim = gd.secimler.get(kaptan) ?? r.catal("kaptan").ornekle(adaylar, gd.tur === "sirala" ? Math.min(3, adaylar.length) : 1);
        gd.secimler.set(kaptan, secim);
        sonuc = gd.tur === "sirala" ? siralaSonucu(kaptan, secim, tahminler, this.kat) : kimSonucu(kaptan, secim[0], tahminler, this.kat);
        this.ista(kaptan, (s) => {
          s.bilindi += sonuc.dogrular.length;
          s.bilinmedi += Math.max(0, tahminler.size - sonuc.dogrular.length);
        });
      }
      const yildiz = sonuc.yildiz ?? r.catal("yildiz").sec(gd.uyeler);
      for (const [kim, p] of Object.entries(sonuc.puanlar)) this.puanEkle(kim, p);
      for (const kim of sonuc.dogrular) this.ista(kim, (s) => s.dogru++);
      this.ista(yildiz, (s) => s.yildiz++);
      const oySayisi = sonuc.oylar?.find((o) => o.id === yildiz)?.sayi ?? 0;
      const satir = doldur(gd.soru.satir, {
        x: this.adBul(yildiz),
        y: sonuc.ikinci ? this.adBul(sonuc.ikinci) : "biri",
        z: sonuc.ucuncu ? this.adBul(sonuc.ucuncu) : "biri",
        p: gd.kaptan ? this.adBul(gd.kaptan) : "biri",
        n: String(oySayisi),
        e: h.esyalar.get(yildiz) ?? "bir şey",
      });
      gd.sonuc = { ...sonuc, yildiz, satir, tahminler: Object.fromEntries(tahminler) };
      gd.secenekler = hamleSecenekleri(r.catal("hamle"), d.durak);
    }
    this.faz = "acilis";
    this.zamanla(this.sureler.acilisMs, () => this.acilisZamani());
    this.botlarHamleYapsin();
    this.dokun();
  }

  hamle(id: string, no: unknown, kisi: unknown): void {
    const d = this.durakDurumu;
    const gd = d?.gruplar.find((g) => g.sonuc?.yildiz === id);
    if (this.faz !== "acilis" || !d || !gd || gd.hamle) throw new OdaHatasi("Şu an seçim sırası sende değil");
    if (typeof no !== "number" || !gd.secenekler?.includes(no)) throw new OdaHatasi("Bunu seçemezsin");
    const h = d.durak.hamleler[no]!;
    let k: string | undefined;
    if (h.kisi) {
      if (typeof kisi !== "string" || kisi === id || !gd.uyeler.includes(kisi)) throw new OdaHatasi("Yanına birini seç");
      k = kisi;
    }
    this.hamleUygula(d, gd, no, k);
  }

  private hamleUygula(d: DurakDurumu, gd: GrupDuragi, no: number, kisi?: string): void {
    const h = this.hikaye;
    const yildiz = gd.sonuc?.yildiz;
    if (!h || !yildiz || gd.hamle) return;
    const hm = d.durak.hamleler[no]!;
    const satir = doldur(hm.satir, { x: this.adBul(yildiz), k: kisi ? this.adBul(kisi) : "biri", e: h.esyalar.get(yildiz) ?? "bir şey" });
    gd.hamle = { metin: hm.metin, satir, ...(kisi ? { kisi } : {}) };
    // Yıldız sonraki durağın kaptanı olur (sorusu kaptanlıysa).
    h.aday.set(gd.grup, yildiz);
    const sonrakiTur = h.turler[d.no + 1];
    if (sonrakiTur && sonrakiTur !== "herkes") {
      const aday = kaptanSec(Rng.tohumdan(`${this.tohum}/plan${d.no}/${gd.grup}`), gd.uyeler, yildiz, h.kaptanSayac, h.sonKaptan.get(gd.grup));
      if (aday) {
        gd.sonrakiKaptan = aday;
        h.aday.set(gd.grup, aday);
      }
    }
    const sayfalar = h.sayfalar.get(gd.grup) ?? [];
    sayfalar.push({ no: d.no + 1, yer: d.durak.yer, resim: d.durak.resim, satirlar: [d.giris, gd.sonuc!.satir, satir] });
    h.sayfalar.set(gd.grup, sayfalar);
    if (d.gruplar.every((g) => g.hamle)) {
      d.bitti = true;
      this.zamanla(this.sureler.hamleSonMs, () => this.durakBaslat(d.no + 1));
    }
    this.dokun();
  }

  /** Süre doldu: hamlesini seçmeyen yıldızlar yerine oyun seçer. */
  private acilisZamani(): void {
    const d = this.durakDurumu;
    if (this.faz !== "acilis" || !d || d.bitti) return;
    const rng = Rng.tohumdan(`${this.tohum}/otomatik${d.no}`);
    for (const gd of d.gruplar) {
      if (gd.hamle || !gd.sonuc) continue;
      const r = rng.catal(`g${gd.grup}`);
      const no = r.sec(gd.secenekler ?? [0]);
      const digerleri = gd.uyeler.filter((x) => x !== gd.sonuc!.yildiz);
      this.hamleUygula(d, gd, no, d.durak.hamleler[no]?.kisi ? r.sec(digerleri) : undefined);
    }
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
      this.takimPuanlari[g]! += SARKI_PUAN.bildi * this.kat;
      this.puanEkle(id, SARKI_PUAN.mirildanan * this.kat);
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

  private elBaslat(i: number): void {
    this.botlariDurdur();
    this.sarkiEli = undefined;
    this.elPuanlari = undefined;
    if (i >= this.elTurleri.length) return this.bitir();
    this.elNo = i;
    this.sarkiEliHazirla(Rng.tohumdan(`${this.tohum}/el${i}`), this.elTurleri[i]!);
    this.elPuanlari = {};
    this.faz = "anons";
    this.zamanla(this.sureler.anonsMs, () => this.anonsBitti());
    this.dokun();
  }

  private anonsBitti(): void {
    if (this.faz !== "anons" || !this.sarkiEli) return;
    if (this.sarkiEli.tur === "kelime") return this.siraBaslat();
    this.faz = "mirildan";
    this.zamanla(this.sureler.mirildanMs, () => this.mirildanBitti());
    this.botlarMirildansin();
    this.dokun();
  }

  // ---------- Final ----------

  /** Takım puanı. Hikâyede otobüs puanı, otobüs büyüklükleri farklı olabileceği için kişi başı ortalamadır. */
  private takimToplamlari(): number[] {
    const g = this.ayarlar.grupSayisi;
    if (this.ayarlar.mod === "sarki") return this.takimPuanlari.slice(0, g);
    const toplam = new Array<number>(g).fill(0);
    const sayi = new Array<number>(g).fill(0);
    for (const o of this.oyuncular.values()) {
      if (o.grup >= g) continue;
      toplam[o.grup]! += this.istatistik.get(o.id)?.puan ?? 0;
      sayi[o.grup]! += 1;
    }
    return toplam.map((t, i) => (sayi[i] ? Math.round(t / sayi[i]!) : 0));
  }

  private bitir(): void {
    this.zamanlayiciTemizle();
    this.botlariDurdur();
    const mod = this.ayarlar.mod;
    const ist = [...this.istatistik.values()].filter((s) => this.oyuncular.has(s.id));
    const siralama = [...ist].sort((a, b) => b.puan - a.puan).map((s) => s.id);
    const toplam = this.takimToplamlari();
    const takimSiralama =
      this.ayarlar.grupSayisi > 1 ? Array.from({ length: this.ayarlar.grupSayisi }, (_, g) => g).sort((a, b) => (toplam[b] ?? 0) - (toplam[a] ?? 0)) : [];
    this.final = { mod, siralama, takimSiralama, oduller: odulleriHesapla(mod, ist) };
    this.finalHikayeler = new Map(this.hikaye?.sayfalar ?? []);
    this.durakDurumu = undefined;
    this.elPuanlari = undefined;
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

  private botlarCevaplasin(): void {
    for (const o of this.oynayanlar()) {
      if (!o.bot) continue;
      this.botIs(this.botGecikmesi(), () => {
        if (this.faz === "tanisma") this.cevap(o.id, "");
      });
    }
  }

  private botlarSecsin(): void {
    const d = this.durakDurumu;
    if (!d) return;
    for (const gd of d.gruplar) {
      for (const id of gd.uyeler) {
        if (!this.oyuncular.get(id)?.bot) continue;
        this.botIs(this.botGecikmesi(2), () => {
          if (this.faz !== "soru" || this.durakDurumu !== d) return;
          const adaylar = this.adaylar(gd, id);
          const n = id === gd.kaptan && gd.tur === "sirala" ? Math.min(3, adaylar.length) : 1;
          try {
            this.sec(id, [...adaylar].sort(() => Math.random() - 0.5).slice(0, n));
          } catch {
            /* süre bitmiş olabilir */
          }
        });
      }
    }
  }

  /** Bot ya da bağlantısı kopmuş yıldız kısa bir beklemeden sonra hamlesini seçer. */
  private botlarHamleYapsin(): void {
    const d = this.durakDurumu;
    if (!d) return;
    for (const gd of d.gruplar) {
      const y = gd.sonuc ? this.oyuncular.get(gd.sonuc.yildiz) : undefined;
      if (!y || (!y.bot && y.bagli)) continue;
      this.botIs(this.botGecikmesi(y.bot ? 2 : 1.5), () => {
        if (this.faz !== "acilis" || this.durakDurumu !== d || gd.hamle) return;
        const no = gd.secenekler?.[Math.floor(Math.random() * (gd.secenekler?.length ?? 1))] ?? 0;
        const digerleri = gd.uyeler.filter((x) => x !== y.id);
        const kisi = d.durak.hamleler[no]?.kisi ? digerleri[Math.floor(Math.random() * digerleri.length)] : undefined;
        this.hamleUygula(d, gd, no, kisi);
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
    if (this.faz === "tanisma") return Boolean(this.hikaye?.cevapVerdi.has(id));
    if (this.faz === "soru") return Boolean(this.grupDuragi(id)?.secimler.has(id));
    if (this.faz === "acilis" && this.durakDurumu) {
      const gd = this.grupDuragi(id);
      return !gd || gd.sonuc?.yildiz !== id || Boolean(gd.hamle);
    }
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
      case "soru": {
        const d = this.durakDurumu;
        if (!d) return;
        const bekleyen = d.gruplar.some((gd) =>
          gd.uyeler.some((id) => {
            const o = this.oyuncular.get(id);
            return o && (o.bot || o.bagli) && !gd.secimler.has(id);
          }),
        );
        if (!bekleyen) this.soruBitti();
        return;
      }
      case "acilis":
        // Yıldızın bağlantısı koptuysa onun yerine seçilsin.
        if (this.durakDurumu && !this.durakDurumu.bitti) this.botlarHamleYapsin();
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

  private hikayeGorunumu(id: string): HikayeGorunumu | undefined {
    const h = this.hikaye;
    if (!h || this.faz === "final" || this.faz === "lobi") return undefined;
    const grup = h.uyeler.get(id) ?? this.oyuncular.get(id)?.grup ?? 0;
    const g: HikayeGorunumu = { grup, grupSayisi: this.ayarlar.grupSayisi };
    if (this.faz === "tanisma") {
      g.tanisma = { soru: h.tanismaSorusu, ...(h.cevapVerdi.has(id) ? { cevabim: h.esyalar.get(id) ?? "" } : {}) };
      return g;
    }
    const d = this.durakDurumu;
    if (!d) return g;
    g.durak = { no: d.no + 1, toplam: h.duraklar.length, yer: d.durak.yer, resim: d.durak.resim, giris: d.giris, ikiKat: d.no === h.duraklar.length - 1 };
    const gd = d.gruplar.find((x) => x.grup === grup);
    if (!gd) return g;
    const icinde = gd.uyeler.includes(id);
    if (this.faz === "soru") {
      const rolum = !icinde ? "izle" : gd.tur === "herkes" ? "oy" : id === gd.kaptan ? "kaptan" : "tahmin";
      g.soru = { tur: gd.tur, metin: gd.soru.soru, rolum, adaylar: icinde ? this.adaylar(gd, id) : [] };
      if (gd.kaptan) g.soru.kaptan = gd.kaptan;
      const s = gd.secimler.get(id);
      if (s) g.soru.secimim = s;
    }
    if (this.faz === "acilis" && gd.sonuc) {
      const s = gd.sonuc;
      g.acilis = {
        tur: gd.tur,
        soru: gd.soru.soru,
        yildiz: s.yildiz,
        satir: s.satir,
        tahminler: s.tahminler,
        dogrular: s.dogrular,
        yakinlar: s.yakinlar,
        puanlar: Object.fromEntries(Object.entries(this.elPuanlari ?? {}).filter(([k]) => gd.uyeler.includes(k))),
      };
      if (gd.kaptan) g.acilis.kaptan = gd.kaptan;
      if (s.ikinci) g.acilis.ikinci = s.ikinci;
      if (s.ucuncu) g.acilis.ucuncu = s.ucuncu;
      if (s.oylar) g.acilis.oylar = s.oylar;
      if (gd.hamle) {
        g.acilis.hamle = gd.hamle;
        if (gd.sonrakiKaptan) g.acilis.sonrakiKaptan = gd.sonrakiKaptan;
      } else if (id === s.yildiz) {
        g.acilis.secenekler = (gd.secenekler ?? []).map((no) => ({ no, metin: d.durak.hamleler[no]!.metin, kisi: Boolean(d.durak.hamleler[no]!.kisi) }));
      }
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
          tamam: this.fazdaTamam(o.id),
        })),
      ben: { id: oyuncuId, ad: ben?.ad ?? "", host: oyuncuId === this.hostId, grup: ben?.grup ?? 0 },
      takimPuanlari: this.takimToplamlari(),
    };
    if (this.bitis) {
      g.kalanMs = Math.max(0, this.bitis - Date.now());
      g.sureMs = this.sure;
    }
    if (oyunda && this.faz !== "final" && this.faz !== "tanisma") {
      if (this.ayarlar.mod === "hikaye" && this.hikaye && this.durakDurumu) {
        const toplam = this.hikaye.duraklar.length;
        g.el = { no: this.durakDurumu.no + 1, toplam, ikiKat: this.durakDurumu.no === toplam - 1, mod: "hikaye", tur: "hikaye" };
      } else if (this.ayarlar.mod === "sarki") {
        const tur = this.elTurleri[this.elNo] ?? "kelime";
        g.el = { no: this.elNo + 1, toplam: this.elTurleri.length, ikiKat: this.elNo === this.elTurleri.length - 1, mod: "sarki", tur };
      }
    }
    const hikaye = this.hikayeGorunumu(oyuncuId);
    if (hikaye) g.hikaye = hikaye;
    const sarki = this.sarkiGorunumu(oyuncuId);
    if (sarki) g.sarki = sarki;
    if (this.faz === "acilis" && this.elPuanlari) g.elPuanlari = this.elPuanlari;
    if (this.faz === "final" && this.final) {
      g.final = { ...this.final };
      const grup = ben?.grup ?? 0;
      const sayfalar = this.finalHikayeler.get(grup);
      if (this.final.mod === "hikaye" && sayfalar) {
        g.final.hikaye = { baslik: this.ayarlar.grupSayisi > 1 ? `${GRUPLAR[grup]?.ad ?? ""} otobüsün yolculuğu` : "Bu yolculuk", sayfalar };
      }
    }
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

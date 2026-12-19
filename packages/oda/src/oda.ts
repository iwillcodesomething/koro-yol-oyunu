/**
 * Bir oyun odası: oyuncular, gruplar, faz geçişleri, zamanlayıcılar ve botlar.
 * Kurallar motorda (hikaye.ts, sarki.ts); oda akışı ve bağlantıları yönetir.
 */
import {
  ADAY_SAYISI,
  anSec,
  azGecenler,
  bayrakAcanlari,
  belirginEksenler,
  cevapSayisi,
  DILEK_PUANI,
  dilekAnahtari,
  dilekEtkisi,
  dilekSec,
  dilekTuttu,
  eksenHesapla,
  gondermeSablonu,
  gozlem,
  gozlemCumlesi,
  koroSahnesi,
  tipBul,
  type Dilek,
  type GondermeTuru,
  type YolTipi,
  bayrakUygula,
  bolumu,
  bosIstatistik,
  doldur,
  EN_COK_DONGU,
  grupSonucu,
  hakemKarari,
  kahramanSonucu,
  kimSonucu,
  odulleriHesapla,
  olasilikSayisi,
  Rng,
  SARKI_PUAN,
  sahneSec,
  sarkiElTurleri,
  sayiOku,
  sonrakiSira,
  sonSec,
  yerTutucular,
  type Icerik,
  type KararSonucu,
  type OyuncuIstatistigi,
  type Sahne,
  type Sarki,
  type SarkiTuru,
  type SecimTuru,
} from "@yol/motor";
import {
  AD_UZUNLUGU,
  EN_AZ_OYUNCU,
  EN_COK_GRUP,
  EN_COK_OYUNCU,
  GRUPLAR,
  SAHNE,
  SARKI_EL,
  type Ayarlar,
  type FinalGorunumu,
  type HakemOyu,
  type HikayeGorunumu,
  type HikayeSayfasi,
  type KisiselFinal,
  type OdaFazi,
  type OdaGorunumu,
  type SarkiGorunumu,
  type Yanit,
} from "@yol/protokol";
import { Defter, DefterHatasi, type DefterKaydi } from "./defter";
import { rastgeleKimlik } from "./kimlik";
import { kufurluMu } from "./kufur";

export interface Sureler {
  /** Hikâyede karar için süre. */
  secimMs: number;
  /** Kararın sonucunun ekranda kalması. */
  sonucMs: number;
  anonsMs: number;
  siraMs: number;
  hakemMs: number;
  mirildanMs: number;
  sarkiAcilisMs: number;
  botGecikmeMs: number;
  /** Mırıldanırken iki "Bildik" arası en az bu kadar geçmeli; arka arkaya basıp puan toplanmasın. */
  bildikAraMs?: number;
  /**
   * Durum yayınları en sık bu aralıkla gider: aynı anda gelen 40 oy, 40 × 40 görünüm yerine birkaç yayında toplanır.
   * İlk değişiklik hemen gider, aralık içindekiler aralığın sonunda tek yayında. 0 ya da yoksa her değişiklik hemen gider.
   */
  yayinAraligiMs?: number;
}

export const VARSAYILAN_SURELER: Sureler = {
  secimMs: 35_000,
  sonucMs: 14_000,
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
  toplam: number;
  bayraklar: Set<string>;
  /** Bu oyunda gelmiş sahneler. */
  kullanilan: Set<string>;
  gecmis: SecimTuru[];
  kahraman: string;
  /** Oyuncu → hikâyede adının geçme sayısı. */
  gorunme: Map<string, number>;
  sayfalar: HikayeSayfasi[];
  /** Bir seçeneğin gönderdiği devam sahnesi. */
  sonraki?: string;
  /** Doruktan sonra devam sahnesiyle bir sahne uzatıldı mı. */
  bisYapildi?: boolean;
  uyeler: Set<string>;
  /** Oyuncunun yol tipi; test çözülmediyse kurayla. */
  tipler: Map<string, { tip: YolTipi; kurayla: boolean }>;
  /** Oyuncunun gizli dileği. */
  dilekler: Map<string, Dilek>;
  /** Oyuncuya bu oyunda gösterilmiş "an" satırları. */
  anlar: Map<string, Set<string>>;
  /** Bayrağı açan karar: sonra o bayrağa bağlı sahne gelince hatırlatılır. */
  kararlar: Map<string, { no: number; kim: string; metin?: string }>;
  /** Bu oyunda işlenen defter kayıtları. */
  defterKullanilan: Set<string>;
  koroYapildi: boolean;
  /** Gelen sahnelerin çizimleri. */
  resimler: string[];
  /** Oyuncu → defterdeki lakapları. */
  lakaplar: Map<string, string[]>;
}

interface SahneDurumu {
  no: number;
  sahne: Sahne;
  anlatim: string;
  kahraman: string;
  r?: string;
  s?: string;
  /** Kim kararında adaylar. */
  adaylar?: string[];
  /** Oyuncu → seçenek sırası ya da kişi. */
  secimler: Map<string, string>;
  sonuc?: KararSonucu & { satir: string; hatirlanacak: boolean };
  /** Oyuncu → o sahnede telefonunda gördüğü kendi satırı. */
  anlar: Map<string, string>;
  hatirlatma?: string;
  gonderme?: string;
  koro?: boolean;
  /** Karar oyuncunun dileğini değiştirdiyse. */
  dilekDegisimi: Map<string, "yaklasti" | "uzaklasti">;
}

interface Profil {
  cevaplar: Record<string, number>;
  ayar: Record<string, number>;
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
  "Bot Halit", "Bot Nermin", "Bot Sabri", "Bot Gönül", "Bot Kâmil", "Bot Pakize", "Bot Yaşar", "Bot Melahat",
  "Bot Tayfun", "Bot Sevim", "Bot Orhan", "Bot Feride", "Bot İhsan", "Bot Nevin", "Bot Ekmel", "Bot Şükran",
  "Bot Hilmi", "Bot Saadet", "Bot Turgut", "Bot Cahide", "Bot Necdet", "Bot Muazzez", "Bot Sedat", "Bot Remziye",
  "Bot Fikret", "Bot Hayriye", "Bot Ziya", "Bot Bedia", "Bot Vedat", "Bot Lütfiye", "Bot Ertuğrul", "Bot Mualla",
  "Bot Şevket", "Bot Nurten", "Bot Haldun", "Bot Perihan", "Bot Erol", "Bot Güzin", "Bot Cevdet", "Bot Saniye",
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

export class Oda {
  hostId: string;
  faz: OdaFazi = "lobi";
  ayarlar: Ayarlar = { mod: "hikaye", grupSayisi: 1, elSayisi: SAHNE.varsayilan };
  sonEtkinlik = Date.now();
  /** Yönetici bağlar: odadaki herkese kısa duyuru. */
  duyuru?: (metin: string) => void;

  private readonly oyuncular = new Map<string, OyuncuKaydi>();
  private tohum = "";
  private elNo = 0;
  private elTurleri: SarkiTuru[] = [];
  private hikaye?: HikayeOyunu;
  private sahneDurumu?: SahneDurumu;
  private sarkiEli?: SarkiEli;
  private elPuanlari?: Record<string, number>;
  private final?: FinalGorunumu;
  private readonly istatistik = new Map<string, OyuncuIstatistigi>();
  private readonly profiller = new Map<string, Profil>();
  private acanlar?: Map<string, number>;
  private readonly kisiselFinal = new Map<string, KisiselFinal>();
  private takimPuanlari: number[] = new Array<number>(EN_COK_GRUP).fill(0);
  private readonly kullanilanKelimeler = new Set<string>();
  private readonly kullanilanSahneler = new Set<string>();
  private olasilikOnbellek?: { anahtar: string; metin: string };
  private readonly kullanilanSarkilar = new Set<string>();
  private bitis?: number;
  private sure?: number;
  private zamanlayici?: ReturnType<typeof setTimeout>;
  /** Faz zamanlayıcısının işi: zamanKontrol() gecikmiş zamanlayıcıyı elle çalıştırabilsin. */
  private zamanlayiciIsi?: () => void;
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
    private readonly defter: Defter = new Defter(),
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
      this.ayarlar.elSayisi = yeni.mod === "hikaye" ? SAHNE.varsayilan : SARKI_EL.varsayilan;
      if (yeni.grupSayisi === undefined) yeni = { ...yeni, grupSayisi: yeni.mod === "hikaye" ? 1 : Math.max(2, this.ayarlar.grupSayisi) };
    }
    if (typeof yeni.elSayisi === "number" && Number.isFinite(yeni.elSayisi)) {
      const s = this.ayarlar.mod === "hikaye" ? SAHNE : SARKI_EL;
      this.ayarlar.elSayisi = Math.min(s.enCok, Math.max(s.enAz, Math.round(yeni.elSayisi)));
    }
    let grup = typeof yeni.grupSayisi === "number" && Number.isFinite(yeni.grupSayisi) ? Math.round(yeni.grupSayisi) : this.ayarlar.grupSayisi;
    const enAz = this.ayarlar.mod === "sarki" ? 2 : 1;
    grup = this.ayarlar.mod === "hikaye" ? 1 : Math.min(EN_COK_GRUP, Math.max(enAz, grup));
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

  // ---------- Kişilik testi ve gönderme defteri ----------

  /** Telefondaki test cevaplarını alır. Oyun sürerken gelirse sonraki oyunda kullanılır. */
  profil(id: string, ham: unknown): void {
    if (!this.oyuncular.has(id)) return;
    const v = (ham ?? {}) as { cevaplar?: unknown; ayar?: unknown };
    const sayilar = (x: unknown, desen: RegExp, sinir: number) => {
      const o: Record<string, number> = {};
      if (x && typeof x === "object") {
        for (const [k, d] of Object.entries(x as Record<string, unknown>).slice(0, 40)) {
          if (desen.test(k) && typeof d === "number" && Number.isFinite(d)) o[k] = Math.max(-sinir, Math.min(sinir, d));
        }
      }
      return o;
    };
    this.profiller.set(id, { cevaplar: sayilar(v.cevaplar, /^s[0-9]{2}$/, 9), ayar: sayilar(v.ayar, /^[a-z]{3,12}$/, 6) });
    this.dokun();
  }

  /** Testi yeterince çözdü mü (soruların en az üçte ikisi). */
  private testli(id: string): boolean {
    const p = this.profiller.get(id);
    const k = this.icerik.kisilik;
    return !!p && cevapSayisi(k, p.cevaplar) * 3 >= k.sorular.length * 2;
  }

  /** Testten tip; test yoksa undefined. */
  private testTipi(id: string): YolTipi | undefined {
    const p = this.profiller.get(id);
    if (!p || !this.testli(id)) return undefined;
    return tipBul(this.icerik.kisilik, eksenHesapla(this.icerik.kisilik, p.cevaplar, p.ayar));
  }

  private defterIsi<T>(is: () => T): T {
    try {
      return is();
    } catch (e) {
      if (e instanceof DefterHatasi) throw new OdaHatasi(e.message);
      throw e;
    }
  }

  defterEkle(id: string, veri: { tur?: unknown; metin?: unknown; kisi?: unknown }): void {
    const o = this.oyuncular.get(id);
    if (!o || o.bot) throw new OdaHatasi("Bir odada değilsin");
    this.defterIsi(() => this.defter.ekle(id, o.ad, veri));
    this.dokun();
  }

  defterSil(id: string, kayitId: unknown): void {
    const o = this.oyuncular.get(id);
    if (!o || typeof kayitId !== "string") throw new OdaHatasi("Bu kayıt artık yok");
    this.defterIsi(() => this.defter.sil(kayitId, { id, ad: o.ad, host: id === this.hostId }));
    this.dokun();
  }

  /** Oda sahibi bütün defteri görür (kaldırmak için). */
  defterListesi(id: string) {
    this.hostMu(id);
    const ben = { id, ad: this.adBul(id) };
    return [...this.defter.hepsi()].reverse().map((k) => this.defter.oge(k, ben));
  }

  /** Lobide herkes kendi yazdıklarını ve kendisi hakkında yazılanları görür. */
  private defterGorunumu(ben: { id: string; ad: string }) {
    const ogeler = [...this.defter.hepsi()]
      .reverse()
      .map((k) => this.defter.oge(k, ben))
      .filter((o) => o.benim || o.hakkimda)
      .slice(0, 40);
    return { toplam: this.defter.sayi, ogeler };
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
      const d = this.sahneDurumu;
      return d && this.hikaye && d.no === this.hikaye.toplam - 1 ? 2 : 1;
    }
    return this.elNo === this.elTurleri.length - 1 ? 2 : 1;
  }

  baslat(id: string): void {
    this.hostMu(id);
    if (this.faz !== "lobi") throw new OdaHatasi("Oyun zaten başladı");
    if (this.oyuncular.size < EN_AZ_OYUNCU) throw new OdaHatasi(`En az ${EN_AZ_OYUNCU} kişi lazım (bot ekleyebilirsin)`);
    if (this.ayarlar.mod === "hikaye") {
      // Hikâyede herkes aynı hikâyede.
      this.ayarlar.grupSayisi = 1;
      for (const o of this.oyuncular.values()) o.grup = 0;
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
    this.hikaye = undefined;
    this.sahneDurumu = undefined;
    this.sarkiEli = undefined;
    if (this.ayarlar.mod === "sarki") {
      this.elTurleri = sarkiElTurleri(this.ayarlar.elSayisi);
      this.elBaslat(0);
      return;
    }
    this.hikayeKur();
    this.sahneBaslat(0);
  }

  /** Oda sahibi bu fazı beklemeden bitirir. */
  gec(id: string): void {
    this.hostMu(id);
    switch (this.faz) {
      case "secim":
        return this.secimBitti();
      case "sonuc":
        return this.sahneBaslat((this.sahneDurumu?.no ?? 0) + 1);
      case "acilis":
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
    this.sahneDurumu = undefined;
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
    const uyeler = new Set(this.oyuncular.keys());
    this.hikaye = {
      toplam: this.ayarlar.elSayisi,
      bayraklar: new Set(),
      kullanilan: new Set(),
      gecmis: [],
      kahraman: rng.sec([...uyeler]),
      gorunme: new Map(),
      sayfalar: [],
      uyeler,
      tipler: new Map(),
      dilekler: new Map(),
      anlar: new Map(),
      kararlar: new Map(),
      defterKullanilan: new Set(),
      koroYapildi: false,
      resimler: [],
      lakaplar: new Map(),
    };
    for (const id of uyeler) this.kisiyiHikayeyeHazirla(id);
  }

  /** Oyuncuya yol tipi, gizli dilek ve defterdeki lakaplarını verir. */
  private kisiyiHikayeyeHazirla(id: string): void {
    const h = this.hikaye;
    if (!h || h.tipler.has(id)) return;
    const rng = Rng.tohumdan(`${this.tohum}/kisi/${id}`);
    const k = this.icerik.kisilik;
    const test = this.oyuncular.get(id)?.bot ? undefined : this.testTipi(id);
    const tip = test ?? rng.catal("tip").sec(k.tipler);
    h.tipler.set(id, { tip, kurayla: !test });
    const verilen = new Map<string, number>();
    for (const d of h.dilekler.values()) verilen.set(dilekAnahtari(d), (verilen.get(dilekAnahtari(d)) ?? 0) + 1);
    this.acanlar ??= bayrakAcanlari(this.icerik.dizi.sahneler);
    h.dilekler.set(id, dilekSec(rng.catal("dilek"), tip, verilen, this.acanlar));
    const ad = this.adBul(id);
    const lakaplar = this.defter
      .hepsi()
      .filter((x) => x.tur === "lakap" && x.kisi && this.defter.hakkinda({ tur: "lakap", metin: "", kisi: x.kisi }, ad))
      .map((x) => x.metin);
    if (lakaplar.length) h.lakaplar.set(id, lakaplar);
  }

  /** Oyun sürerken gelen de hikâyeye girer; o andaki karara da katılabilir. */
  private gecKalanHikayeye(id: string): void {
    this.hikaye?.uyeler.add(id);
    this.kisiyiHikayeyeHazirla(id);
  }

  /** Hikâyede oynayanlar: bağlı ya da bot. */
  private oynayanlar(): OyuncuKaydi[] {
    const h = this.hikaye;
    return h ? this.aktifler().filter((o) => h.uyeler.has(o.id)) : [];
  }

  /** Şablondaki adları sayar: hikâyede adı az geçen sonra öne çıkar. */
  private gorundu(sablon: string, adlar: Record<string, string | undefined>): void {
    const h = this.hikaye;
    if (!h) return;
    for (const y of yerTutucular(sablon)) {
      const id = adlar[y.ad];
      if (id) h.gorunme.set(id, (h.gorunme.get(id) ?? 0) + 1);
    }
    for (const id of new Set(yerTutucular(sablon).map((y) => adlar[y.ad]).filter((x): x is string => !!x))) {
      this.ista(id, (s) => s.gorunme++);
    }
  }

  /** Sıradaki sahne: bekleyen devam sahnesi uyuyorsa o, değilse dizi seçer. */
  private sahneBul(rng: Rng, no: number): Sahne {
    const h = this.hikaye!;
    const dizi = this.icerik.dizi;
    const bolum = bolumu(no, h.toplam);
    if (h.sonraki) {
      const devam = dizi.sahneler.find((s) => s.id === h.sonraki);
      if (!devam || h.kullanilan.has(devam.id) || (devam.bolum === "yol" && bolum !== "yol")) h.sonraki = undefined;
      else if (devam.bolum === bolum) {
        h.sonraki = undefined;
        return devam;
      }
    }
    const dilekBayraklari = new Set([...h.dilekler.values()].map((d) => d.bayrak));
    return sahneSec(rng, dizi, {
      bolum,
      bayraklar: h.bayraklar,
      kullanilan: h.kullanilan,
      eskiler: this.kullanilanSahneler,
      gecmis: h.gecmis,
      dilekBayraklari,
      resimler: h.resimler,
      devamsiz: bolum === "yol" && no === h.toplam - 2,
    });
  }

  private sahneBaslat(no: number): void {
    const h = this.hikaye;
    this.botlariDurdur();
    if (!h) return;
    if (no >= h.toplam) {
      // Doruktaki kararın devam sahnesi varsa oyun bir sahne uzar ("bis"); yoksa karar boşa düşerdi.
      const devam = h.sonraki && !h.bisYapildi ? this.icerik.dizi.sahneler.find((s) => s.id === h.sonraki) : undefined;
      if (!devam || devam.bolum !== "doruk" || h.kullanilan.has(devam.id)) return this.bitir();
      h.bisYapildi = true;
      h.toplam = no + 1;
    }
    const rng = Rng.tohumdan(`${this.tohum}/sahne${no}`);
    let sahne = this.sahneBul(rng.catal("sahne"), no);
    // Bölümün ortasında, koronun defterinde söz ya da anı varsa bir kez: herkesin birini seçtiği koro sahnesi.
    let koro = false;
    if (!h.koroYapildi && bolumu(no, h.toplam) === "yol" && no >= Math.floor(h.toplam / 2) && !sahne.devam && !sahne.kosul?.var?.length) {
      const g = this.defterSec(rng.catal("koro"), ["soz", "ani"]);
      const ks = g && koroSahnesi(rng.catal("koro-sahne"), this.icerik.koro, g, no);
      if (g && ks) {
        sahne = ks;
        koro = true;
        h.koroYapildi = true;
        h.defterKullanilan.add(g.id);
      }
    }
    h.kullanilan.add(sahne.id);
    this.kullanilanSahneler.add(sahne.id);
    h.resimler.push(sahne.resim);
    const ids = this.oynayanlar().map((o) => o.id);
    if (!ids.includes(h.kahraman)) h.kahraman = rng.catal("kahraman").sec(ids);
    const [r, s] = azGecenler(rng.catal("figuran"), ids, h.gorunme, 2, [h.kahraman]);
    const sablon = rng.catal("anlatim").sec(sahne.anlatim);
    const adlar = { k: h.kahraman, r, s };
    this.gorundu(sablon, adlar);
    const anlatimAdlari = this.anlatimAdlari(adlar, rng.catal("lakap"));
    // Bu sahne önceki bir karar yüzünden geldiyse, o kararı adıyla hatırlat.
    const kayit = (sahne.kosul?.var ?? []).map((b) => h.kararlar.get(b)).find((x) => !!x);
    const hatirlatma = kayit && !sahne.devam ? this.hatirlatmaMetni(kayit) : undefined;
    // Koronun defterinden bir satır: söz, huy ya da anı, adlarla.
    let gonderme: string | undefined;
    if (!koro && rng.catal("gonderme-zar").zar(0.45)) {
      // Koro sahnesi gelene kadar anılar ona saklanır (az anı varsa).
      const aniSakla = !h.koroYapildi && this.defter.hepsi().filter((x) => x.tur === "ani" && !h.defterKullanilan.has(x.id)).length < 3;
      const g = this.defterSec(rng.catal("gonderme"), aniSakla ? ["soz", "huy"] : ["soz", "huy", "ani"]);
      const gs = g && gondermeSablonu(rng.catal("gonderme-sablon"), this.icerik.koro, g);
      if (g && gs) {
        h.defterKullanilan.add(g.id);
        this.gorundu(gs, adlar);
        gonderme = doldur(gs, anlatimAdlari);
      }
    }
    const d: SahneDurumu = {
      no,
      sahne,
      anlatim: doldur(sablon, anlatimAdlari),
      kahraman: h.kahraman,
      ...(r ? { r } : {}),
      ...(s ? { s } : {}),
      secimler: new Map(),
      anlar: this.anlariHazirla(rng.catal("an"), sahne.resim, ids),
      dilekDegisimi: new Map(),
      ...(hatirlatma ? { hatirlatma } : {}),
      ...(gonderme ? { gonderme } : {}),
      ...(koro ? { koro } : {}),
    };
    if (sahne.secim.tur === "kim") {
      d.adaylar = rng.catal("aday").karistir(azGecenler(rng.catal("adaylar"), ids, h.gorunme, Math.min(ADAY_SAYISI, ids.length), [h.kahraman]));
    }
    this.sahneDurumu = d;
    this.elPuanlari = undefined;
    this.faz = "secim";
    this.zamanla(this.sureler.secimMs, () => this.secimBitti());
    this.botlarSecsin();
    this.dokun();
  }

  /** Kimlikleri adlara çevirir. */
  private adlar(kimlikler: Record<string, string | undefined>): Record<string, string> {
    const a: Record<string, string> = {};
    for (const [k, id] of Object.entries(kimlikler)) if (id) a[k] = this.adBul(id);
    return a;
  }

  /** Anlatımdaki adlar: defterde lakabı olan bazen lakabıyla anılır ("Emoji Bakanı Faruk"). */
  private anlatimAdlari(kimlikler: Record<string, string | undefined>, rng: Rng): Record<string, string> {
    const a = this.adlar(kimlikler);
    const h = this.hikaye;
    for (const [k, id] of Object.entries(kimlikler)) {
      const lakaplar = id ? h?.lakaplar.get(id) : undefined;
      if (lakaplar?.length && rng.catal(k).zar(0.35)) a[k] = `${rng.catal(`${k}-l`).sec(lakaplar)} ${a[k]}`;
    }
    return a;
  }

  private hatirlatmaMetni(k: { no: number; kim: string; metin?: string }): string {
    return k.metin ? `${k.no}. sahnedeki karar geri döndü: ${k.kim}, "${k.metin}".` : `${k.no}. sahnedeki karar geri döndü: seçilen ${k.kim}.`;
  }

  /** Defterden bu oyunda işlenmemiş bir kayıt: odadakilerden söz eden ve az kullanılan öne çıkar. */
  private defterSec(rng: Rng, turler: readonly GondermeTuru[]): DefterKaydi | undefined {
    const h = this.hikaye;
    if (!h) return undefined;
    const adlar = [...h.uyeler].map((id) => this.adBul(id));
    const adaylar = this.defter.hepsi().filter((k) => turler.includes(k.tur) && !h.defterKullanilan.has(k.id));
    if (!adaylar.length) return undefined;
    return rng.agirlikliSec(adaylar, (k) => {
      const gecen = this.defter.gecenler(k, adlar).length;
      return (gecen ? 3 : 1) / (1 + k.kullanim);
    });
  }

  /** Her insan oyuncuya tipine ve sahnenin ortamına göre kendi satırı; {r} başka bir oyuncu. */
  private anlariHazirla(rng: Rng, resim: string, ids: readonly string[]): Map<string, string> {
    const h = this.hikaye!;
    const m = new Map<string, string>();
    for (const id of ids) {
      if (this.oyuncular.get(id)?.bot) continue;
      const t = h.tipler.get(id);
      if (!t) continue;
      let kullanilan = h.anlar.get(id);
      if (!kullanilan) h.anlar.set(id, (kullanilan = new Set()));
      const sablon = anSec(rng.catal(`s-${id}`), t.tip, resim, kullanilan);
      kullanilan.add(sablon);
      const digerleri = ids.filter((x) => x !== id);
      const r = digerleri.length ? rng.catal(`r-${id}`).sec(digerleri) : undefined;
      m.set(id, doldur(sablon, this.adlar({ r })));
    }
    return m;
  }

  private secenekSayisi(d: SahneDurumu): number {
    return d.sahne.secim.tur === "kim" ? 0 : d.sahne.secim.secenekler.length;
  }

  sec(id: string, ham: unknown): void {
    const d = this.sahneDurumu;
    const h = this.hikaye;
    if (this.faz !== "secim" || !d || !h?.uyeler.has(id)) throw new OdaHatasi("Seçim süresi bitti");
    if (typeof ham !== "string") throw new OdaHatasi("Bunu seçemezsin");
    if (d.sahne.secim.tur === "kim") {
      if (!d.adaylar?.includes(ham)) throw new OdaHatasi("Bunu seçemezsin");
    } else {
      const no = Number(ham);
      if (!/^\d+$/.test(ham) || no >= this.secenekSayisi(d)) throw new OdaHatasi("Bunu seçemezsin");
    }
    d.secimler.set(id, ham);
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  private secimBitti(): void {
    const d = this.sahneDurumu;
    const h = this.hikaye;
    if (this.faz !== "secim" || !d || !h) return;
    this.botlariDurdur();
    const rng = Rng.tohumdan(`${this.tohum}/sonuc${d.no}`);
    const kat = this.kat;
    const secim = d.sahne.secim;
    const sayisal = (m: ReadonlyMap<string, string>) => new Map([...m].map(([k, v]) => [k, Number(v)] as const));
    let sonuc: KararSonucu;
    let sablon: string;
    let karar: string;
    let kim: string;
    let metin: string | undefined;
    let ac: readonly string[] | undefined;
    let kapat: readonly string[] | undefined;
    const adlar: Record<string, string | undefined> = { k: d.kahraman, r: d.r, s: d.s };
    if (secim.tur === "kim") {
      sonuc = kimSonucu(rng.catal("kim"), d.secimler, d.adaylar ?? [], kat);
      sablon = secim.sonuc;
      ac = secim.bayrak;
      adlar.x = sonuc.kisi;
      h.kahraman = sonuc.kisi!;
      this.ista(sonuc.kisi!, (s) => s.kahraman++);
      karar = `Seçilen: ${this.adBul(sonuc.kisi!)}`;
      kim = this.adBul(sonuc.kisi!);
    } else {
      const n = secim.secenekler.length;
      if (secim.tur === "grup") {
        sonuc = grupSonucu(rng.catal("grup"), sayisal(d.secimler), n, kat);
        for (const id of sonuc.dogrular) this.ista(id, (s) => s.cogunluk++);
        for (const id of sonuc.yanilanlar) this.ista(id, (s) => s.muhalif++);
        karar = `Otobüs: ${secim.secenekler[sonuc.secilen]!.metin}`;
        kim = "otobüs";
        metin = secim.secenekler[sonuc.secilen]!.metin;
      } else {
        const kendi = d.secimler.get(d.kahraman);
        const tahminler = sayisal(new Map([...d.secimler].filter(([id]) => id !== d.kahraman)));
        sonuc = kahramanSonucu(rng.catal("kahraman"), d.kahraman, kendi === undefined ? undefined : Number(kendi), tahminler, n, kat);
        d.secimler.set(d.kahraman, String(sonuc.secilen));
        for (const id of sonuc.dogrular) this.ista(id, (s) => s.dogru++);
        this.ista(d.kahraman, (s) => (s.bilinmedi += sonuc.yanilanlar.length));
        karar = `${this.adBul(d.kahraman)}: ${secim.secenekler[sonuc.secilen]!.metin}`;
        kim = this.adBul(d.kahraman);
        metin = secim.secenekler[sonuc.secilen]!.metin;
        // Kahramanı bilenlerden adı en az geçen sahneyi devralır: kalabalıkta herkes sırayla öne çıkar.
        const [devralan] = azGecenler(rng.catal("devir"), sonuc.dogrular, h.gorunme, 1, [d.kahraman]);
        if (devralan) {
          h.kahraman = devralan;
          this.ista(devralan, (s) => s.kahraman++);
        }
      }
      const c = secim.secenekler[sonuc.secilen]!;
      sablon = c.sonuc;
      ac = c.bayrak;
      kapat = c.sil;
      if (c.sonraki) h.sonraki = c.sonraki;
      const digerleri = [...h.uyeler].filter((x) => x !== d.kahraman);
      const yAday = sonuc.yanilanlar.length ? sonuc.yanilanlar : digerleri;
      adlar.y = azGecenler(rng.catal("y"), yAday, h.gorunme, 1, [d.kahraman, d.r ?? "", d.s ?? ""])[0];
    }
    // Yeni açılan bayraklar ileride bir sahneyi getirirse, bu kararı kimin verdiği hatırlatılır.
    for (const b of ac ?? []) if (!h.bayraklar.has(b)) h.kararlar.set(b, { no: d.no + 1, kim, ...(metin ? { metin } : {}) });
    for (const b of kapat ?? []) h.kararlar.delete(b);
    for (const [id, dilek] of h.dilekler) {
      const etki = dilekEtkisi(dilek, ac, kapat);
      if (etki && h.bayraklar.has(dilek.bayrak) !== ((ac ?? []).includes(dilek.bayrak))) {
        d.dilekDegisimi.set(id, etki === "yarar" ? "yaklasti" : "uzaklasti");
      }
    }
    bayrakUygula(h.bayraklar, ac, kapat);
    h.gecmis.push(secim.tur);
    for (const [kim, p] of Object.entries(sonuc.puanlar)) this.puanEkle(kim, p);
    const oy = sonuc.dagilim.find((x) => x.anahtar === (secim.tur === "kim" ? sonuc.kisi : String(sonuc.secilen)))?.sayi ?? 0;
    this.gorundu(sablon, adlar);
    const satir = doldur(sablon, { ...this.adlar(adlar), n: String(oy) });
    d.sonuc = { ...sonuc, satir, hatirlanacak: !!(ac?.length || kapat?.length) };
    this.elPuanlari = { ...sonuc.puanlar };
    h.sayfalar.push({
      no: d.no + 1,
      yer: d.sahne.yer,
      resim: d.sahne.resim,
      satirlar: d.gonderme ? [d.anlatim, d.gonderme, satir] : [d.anlatim, satir],
      karar,
      ...(d.hatirlatma ? { hatirlatma: d.hatirlatma } : {}),
    });
    this.faz = "sonuc";
    this.zamanla(this.sureler.sonucMs, () => this.sahneBaslat(d.no + 1));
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

  /** Şarkı Savaşı takım puanları; hikâyede takım yok. */
  private takimToplamlari(): number[] {
    return this.ayarlar.mod === "sarki" ? this.takimPuanlari.slice(0, this.ayarlar.grupSayisi) : [];
  }

  private bitir(): void {
    this.zamanlayiciTemizle();
    this.botlariDurdur();
    const mod = this.ayarlar.mod;
    const h = this.hikaye;
    // Tutan gizli dilek sıralamadan önce puana eklenir.
    if (mod === "hikaye" && h) for (const [id, d] of h.dilekler) if (dilekTuttu(d, h.bayraklar)) this.puanEkle(id, DILEK_PUANI);
    const ist = [...this.istatistik.values()].filter((s) => this.oyuncular.has(s.id));
    const siralama = [...ist].sort((a, b) => b.puan - a.puan).map((s) => s.id);
    const toplam = this.takimToplamlari();
    const takimSiralama =
      mod === "sarki" && this.ayarlar.grupSayisi > 1
        ? Array.from({ length: this.ayarlar.grupSayisi }, (_, g) => g).sort((a, b) => (toplam[b] ?? 0) - (toplam[a] ?? 0))
        : [];
    this.final = { mod, siralama, takimSiralama, oduller: odulleriHesapla(mod, ist) };
    if (mod === "hikaye" && h) {
      const rng = Rng.tohumdan(`${this.tohum}/son`);
      const son = sonSec(rng.catal("son"), this.icerik.dizi, h.bayraklar);
      const ids = [...h.uyeler];
      const [r, s] = azGecenler(rng.catal("figuran"), ids, h.gorunme, 2, [h.kahraman]);
      const adlar = this.adlar({ k: h.kahraman, r, s });
      const dilekler = [...h.dilekler]
        .filter(([id]) => this.oyuncular.has(id))
        .map(([id, d]) => ({ oyuncuId: id, tip: h.tipler.get(id)?.tip.ad ?? "", metin: this.dilekMetni(d), tuttu: dilekTuttu(d, h.bayraklar) }));
      this.final.hikaye = {
        baslik: son.baslik,
        sayfalar: [...h.sayfalar],
        son: { baslik: son.baslik, satirlar: son.satirlar.map((m) => doldur(m, adlar)) },
        dilekler,
      };
      this.kisiselFinalleriHazirla(rng.catal("kisisel"));
      this.defter.kullanildi([...h.defterKullanilan]);
    }
    this.sahneDurumu = undefined;
    this.elPuanlari = undefined;
    this.faz = "final";
    this.dokun();
  }

  private dilekMetni(d: Dilek): string {
    return this.icerik.kisilik.dilekler[d.bayrak]?.[d.istek] ?? d.bayrak;
  }

  /** Her insan oyuncuya kendi kapanışı: tipi, dileği ve oyunda nasıl davrandığı. */
  private kisiselFinalleriHazirla(rng: Rng): void {
    const h = this.hikaye;
    if (!h) return;
    const k = this.icerik.kisilik;
    this.kisiselFinal.clear();
    const ids = [...h.uyeler].filter((id) => this.oyuncular.has(id));
    for (const id of ids) {
      if (this.oyuncular.get(id)?.bot) continue;
      const t = h.tipler.get(id);
      const ist = this.istatistik.get(id);
      if (!t || !ist) continue;
      const r = rng.catal(id);
      const p = this.profiller.get(id);
      const puan = p && !t.kurayla ? eksenHesapla(k, p.cevaplar, p.ayar) : t.tip.eksen;
      const digerleri = ids.filter((x) => x !== id);
      const diger = digerleri.length ? r.catal("r").sec(digerleri) : undefined;
      const d = h.dilekler.get(id);
      const tuttu = d ? dilekTuttu(d, h.bayraklar) : false;
      const ayar = Object.fromEntries(Object.entries(gozlem(ist)).filter(([, v]) => typeof v === "number" && v !== 0)) as Record<string, number>;
      this.kisiselFinal.set(id, {
        tip: { ad: t.tip.ad, ozet: t.tip.ozet },
        kurayla: t.kurayla,
        belirgin: belirginEksenler(k, puan),
        ...(d ? { dilek: { metin: this.dilekMetni(d), tuttu, satir: r.catal("dilek").sec(tuttu ? k.dilekSonu.oldu : k.dilekSonu.olmadi) } } : {}),
        kapanis: doldur(r.catal("kapanis").sec(t.tip.kapanis), this.adlar({ r: diger })),
        gozlem: gozlemCumlesi(ist),
        ayar,
        oyun: this.tohum,
      });
    }
  }

  // ---------- Botlar ----------

  private botGecikmesi(kat = 1): number {
    return this.sureler.botGecikmeMs * kat * (0.4 + Math.random() * 1.2);
  }

  private botIs(gecikme: number, is: () => void): void {
    this.botZamanlayicilari.push(setTimeout(is, gecikme));
  }

  private botlarSecsin(): void {
    const d = this.sahneDurumu;
    if (!d) return;
    for (const o of this.oynayanlar()) {
      if (!o.bot) continue;
      this.botIs(this.botGecikmesi(2), () => {
        if (this.faz !== "secim" || this.sahneDurumu !== d) return;
        const secenekler = d.sahne.secim.tur === "kim" ? (d.adaylar ?? []) : Array.from({ length: this.secenekSayisi(d) }, (_, i) => String(i));
        try {
          this.sec(o.id, secenekler[Math.floor(Math.random() * secenekler.length)]);
        } catch {
          /* süre bitmiş olabilir */
        }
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
    if (this.faz === "secim") return Boolean(this.sahneDurumu?.secimler.has(id));
    if (this.faz === "hakem") return Boolean(this.sarkiEli?.hakemOylari[id]);
    return false;
  }

  /** Herkes yaptıysa süreyi beklemeden ilerler. */
  private ilerlemeyiKontrolEt(): void {
    const herkes = (liste: OyuncuKaydi[]) => liste.length > 0 && liste.every((o) => this.fazdaTamam(o.id));
    switch (this.faz) {
      case "secim":
        if (herkes(this.oynayanlar())) this.secimBitti();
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
    const calis = () => {
      if (this.zamanlayiciIsi !== calis) return;
      this.zamanlayici = undefined;
      this.zamanlayiciIsi = undefined;
      is();
    };
    this.zamanlayiciIsi = calis;
    this.zamanlayici = setTimeout(calis, ms);
  }

  /**
   * Süresi geçmiş faz zamanlayıcısını hemen çalıştırır. Telefonda uygulama arka plana geçince WebView
   * zamanlayıcıları yavaşlatabilir; Android tarafı saniyede bir bunu çağırır, oyun takılmaz.
   */
  zamanKontrol(simdi = Date.now()): void {
    if (this.zamanlayiciIsi && this.bitis !== undefined && simdi >= this.bitis) this.zamanlayiciIsi();
  }

  private zamanlayiciTemizle(): void {
    if (this.zamanlayici) clearTimeout(this.zamanlayici);
    this.zamanlayici = undefined;
    this.zamanlayiciIsi = undefined;
    this.bitis = undefined;
    this.sure = undefined;
  }

  kapat(): void {
    this.zamanlayiciTemizle();
    this.botlariDurdur();
  }

  /** Faz ya da el değiştiğinde değişen anahtar: yayın aralığı bu değişiklikleri bekletmez. */
  fazAnahtari(): string {
    return `${this.faz}:${this.sahneDurumu?.no ?? ""}:${this.elNo}`;
  }

  private dokun(): void {
    this.sonEtkinlik = Date.now();
    this.degisti(this);
  }

  // ---------- Görünüm ----------

  private hikayeGorunumu(id: string): HikayeGorunumu | undefined {
    const h = this.hikaye;
    const d = this.sahneDurumu;
    if (!h || !d || (this.faz !== "secim" && this.faz !== "sonuc")) return undefined;
    const secim = d.sahne.secim;
    const g: HikayeGorunumu = {
      sahne: {
        no: d.no + 1,
        toplam: h.toplam,
        yer: d.sahne.yer,
        resim: d.sahne.resim,
        anlatim: d.anlatim,
        ikiKat: d.no === h.toplam - 1,
        tur: secim.tur,
        soru: secim.tur === "kahraman" ? doldur(secim.soru, this.adlar({ k: d.kahraman })) : secim.soru,
        kahraman: d.kahraman,
        ...(d.hatirlatma ? { hatirlatma: d.hatirlatma } : {}),
        ...(d.gonderme ? { gonderme: d.gonderme } : {}),
        ...(d.koro ? { koro: true } : {}),
      },
    };
    const an = d.anlar.get(id);
    if (an) g.an = an;
    const dilek = h.dilekler.get(id);
    if (dilek && !this.oyuncular.get(id)?.bot) g.dilek = { metin: this.dilekMetni(dilek), tutuyor: dilekTuttu(dilek, h.bayraklar) };
    const secenekler = secim.tur === "kim" ? undefined : secim.secenekler.map((c) => c.metin);
    const secimim = d.secimler.get(id);
    if (this.faz === "secim") {
      const oynayanlar = this.oynayanlar();
      const rolum = !h.uyeler.has(id) ? "izle" : secim.tur === "grup" ? "oy" : secim.tur === "kim" ? "oy" : id === d.kahraman ? "kahraman" : "tahmin";
      g.secim = {
        rolum,
        secen: oynayanlar.filter((o) => d.secimler.has(o.id)).length,
        toplam: oynayanlar.length,
        ...(secenekler ? { secenekler } : {}),
        ...(d.adaylar ? { adaylar: d.adaylar } : {}),
        ...(secimim !== undefined ? { secimim } : {}),
        ...(dilek && secim.tur !== "kim" ? { isaretler: secim.secenekler.map((c) => dilekEtkisi(dilek, c.bayrak, c.sil) ?? null) } : {}),
      };
    }
    if (this.faz === "sonuc" && d.sonuc) {
      const s = d.sonuc;
      g.sonuc = {
        tur: secim.tur,
        soru: g.sahne!.soru,
        secilen: s.secilen,
        dagilim: s.dagilim,
        satir: s.satir,
        dogrular: s.dogrular,
        puanlar: s.puanlar,
        kahraman: h.kahraman,
        ...(secenekler ? { secenekler } : {}),
        ...(s.kisi ? { kisi: s.kisi } : {}),
        ...(secimim !== undefined ? { secimim } : {}),
        ...(s.hatirlanacak ? { hatirlanacak: true } : {}),
        ...(d.dilekDegisimi.has(id) ? { dilegim: d.dilekDegisimi.get(id)! } : {}),
      };
    }
    return g;
  }

  /** Lobide gösterilen olası hikâye sayısı; oyuncu ve sahne sayısı değişince yeniden hesaplanır. */
  private olasilik(): string {
    const n = Math.max(EN_AZ_OYUNCU, this.oyuncular.size);
    const anahtar = `${n}/${this.ayarlar.elSayisi}`;
    if (this.olasilikOnbellek?.anahtar !== anahtar) {
      this.olasilikOnbellek = { anahtar, metin: sayiOku(olasilikSayisi(this.icerik.dizi, this.ayarlar.elSayisi, n)) };
    }
    return this.olasilikOnbellek.metin;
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
          ...(!oyunda && !o.bot && this.testli(o.id) ? { testli: true } : {}),
          ...(oyunda && this.hikaye?.tipler.get(o.id) ? { tip: this.hikaye.tipler.get(o.id)!.tip.ad } : {}),
        })),
      ben: { id: oyuncuId, ad: ben?.ad ?? "", host: oyuncuId === this.hostId, grup: ben?.grup ?? 0 },
      takimPuanlari: this.takimToplamlari(),
    };
    if (this.bitis) {
      g.kalanMs = Math.max(0, this.bitis - Date.now());
      g.sureMs = this.sure;
    }
    if (oyunda && this.faz !== "final") {
      if (this.ayarlar.mod === "hikaye" && this.hikaye && this.sahneDurumu) {
        const toplam = this.hikaye.toplam;
        g.el = { no: this.sahneDurumu.no + 1, toplam, ikiKat: this.sahneDurumu.no === toplam - 1, mod: "hikaye", tur: "hikaye" };
      } else if (this.ayarlar.mod === "sarki") {
        const tur = this.elTurleri[this.elNo] ?? "kelime";
        g.el = { no: this.elNo + 1, toplam: this.elTurleri.length, ikiKat: this.elNo === this.elTurleri.length - 1, mod: "sarki", tur };
      }
    }
    const hikaye = this.hikayeGorunumu(oyuncuId);
    if (hikaye) g.hikaye = hikaye;
    const sarki = this.sarkiGorunumu(oyuncuId);
    if (sarki) g.sarki = sarki;
    if ((this.faz === "acilis" || this.faz === "sonuc") && this.elPuanlari) g.elPuanlari = this.elPuanlari;
    const tipim = this.hikaye?.tipler.get(oyuncuId)?.tip ?? (!oyunda ? this.testTipi(oyuncuId) : undefined);
    if (tipim) g.ben.tip = { ad: tipim.ad, ozet: tipim.ozet };
    if (this.faz === "final" && this.final) {
      const benim = this.kisiselFinal.get(oyuncuId);
      g.final = benim ? { ...this.final, benim } : this.final;
    }
    if (this.faz === "lobi" && this.ayarlar.mod === "hikaye") g.olasilik = this.olasilik();
    if (this.faz === "lobi" && ben) g.defter = this.defterGorunumu(ben);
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

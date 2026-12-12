/**
 * Bir oyun odası: oyuncular, faz geçişleri, zamanlayıcılar ve botlar.
 * Puan ve plan kuralları motorda (parti.ts); oda akışı ve bağlantıları yönetir.
 */
import {
  doldurDestani,
  doldurSonucu,
  itirafDestani,
  kimYaparDestani,
  kimYaparSonucu,
  kimYazdiSonucu,
  odulleriHesapla,
  oylamaSecenekleri,
  planKur,
  Rng,
  soruMetni,
  type Icerik,
  type OyuncuIstatistigi,
  type OyunPlani,
  type PlanTuru,
  type TurCikti,
} from "@yol/motor";
import {
  AD_UZUNLUGU,
  CEVAP_UZUNLUGU,
  EN_AZ_OYUNCU,
  EN_AZ_TUR,
  EN_COK_OYUNCU,
  EN_COK_SECENEK,
  EN_COK_TUR,
  VARSAYILAN_TUR,
  type FinalGorunumu,
  type OdaFazi,
  type OdaGorunumu,
  type SecenekOzeti,
  type TurGorunumu,
  type Yanit,
} from "@yol/protokol";
import { rastgeleKimlik } from "./kimlik";
import { kufurluMu } from "./kufur";

export interface Sureler {
  kadroMs: number;
  yazMs: number;
  oylaMs: number;
  sonucMs: number;
  botGecikmeMs: number;
}

export const VARSAYILAN_SURELER: Sureler = {
  kadroMs: 7_000,
  yazMs: 35_000,
  oylaMs: 15_000,
  sonucMs: 9_000,
  botGecikmeMs: 2_500,
};

/** Puanı olmayan doldurma cevaplarının yazarı (az cevap gelince oylama boş kalmasın diye). */
export const YOL = "yol";

interface OyuncuKaydi {
  id: string;
  ad: string;
  bot: boolean;
  bagli: boolean;
  renk: number;
  emoji: string;
}

interface Cevap {
  id: string;
  yazanId: string;
  metin: string;
}

interface TurDurumu {
  plan: PlanTuru;
  soru: string;
  cevaplar: Map<string, Cevap>;
  /** Oy veren → seçtiği (cevap kimliği ya da oyuncu kimliği). */
  oylar: Record<string, string>;
  /** Doldur: oyuncuya özel seçenekler. */
  secenekler: Map<string, Cevap[]>;
  /** Kim yazdı: tahmin edilen cevap. */
  gosterilen?: Cevap;
  cikti?: TurCikti;
  destanSatiri?: string;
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

export function cevapTemizle(ham: unknown): string {
  const metin = metinTemizle(ham, CEVAP_UZUNLUGU);
  if (metin.length < 1) throw new OdaHatasi("Bir şey yaz");
  if (kufurluMu(metin, { hafifSerbest: true })) throw new OdaHatasi("Bu kelime olmaz, başka türlü yaz");
  return metin;
}

export class Oda {
  hostId: string;
  faz: OdaFazi = "lobi";
  ayarlar = { turSayisi: VARSAYILAN_TUR };
  sonEtkinlik = Date.now();
  /** Yönetici bağlar: odadaki herkese kısa duyuru. */
  duyuru?: (metin: string) => void;

  private readonly oyuncular = new Map<string, OyuncuKaydi>();
  private plan?: OyunPlani;
  private tohum = "";
  private turNo = 0;
  private tur?: TurDurumu;
  private destan: string[] = [];
  private final?: FinalGorunumu;
  private readonly istatistik = new Map<string, OyuncuIstatistigi>();
  private readonly kullanilanSorular = new Set<string>();
  private bitis?: number;
  private sure?: number;
  private zamanlayici?: ReturnType<typeof setTimeout>;
  private botZamanlayicilari: ReturnType<typeof setTimeout>[] = [];
  private oyunSayaci = 0;
  private renkSayaci = 0;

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

  private oyuncuEkle(id: string, ad: string, bot: boolean): void {
    const kullanilan = new Set([...this.oyuncular.values()].map((o) => o.emoji));
    const bos = this.icerik.emojiler.filter((e) => !kullanilan.has(e));
    const havuz = bos.length ? bos : this.icerik.emojiler;
    const emoji = havuz[Math.floor(Math.random() * havuz.length)] as string;
    this.oyuncular.set(id, { id, ad, bot, bagli: true, renk: this.renkSayaci++, emoji });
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

  /** Yeni oyuncu ekler ya da var olanı yeniden bağlar. */
  katil(id: string, hamAd: string): void {
    const mevcut = this.oyuncular.get(id);
    if (mevcut) {
      mevcut.bagli = true;
      if (this.faz === "lobi") mevcut.ad = this.essizAd(adTemizle(hamAd), id);
      this.dokun();
      return;
    }
    if (this.faz !== "lobi") throw new OdaHatasi("Oyun sürüyor. Bu el bitince gel.");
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
    if (this.faz === "lobi") this.oyuncular.delete(id);
    else o.bagli = false;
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

  ayarDegistir(id: string, turSayisi: number): void {
    this.hostMu(id);
    if (this.faz !== "lobi") return;
    if (!Number.isFinite(turSayisi)) return;
    this.ayarlar.turSayisi = Math.min(EN_COK_TUR, Math.max(EN_AZ_TUR, Math.round(turSayisi)));
    this.dokun();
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

  baslat(id: string): void {
    this.hostMu(id);
    if (this.faz !== "lobi") throw new OdaHatasi("Oyun zaten başladı");
    if (this.oyuncular.size < EN_AZ_OYUNCU) throw new OdaHatasi(`En az ${EN_AZ_OYUNCU} kişi lazım (bot ekleyebilirsin)`);
    this.oyunSayaci++;
    this.tohum = `${this.kod}-${this.oyunSayaci}-${rastgeleKimlik(4)}`;
    this.plan = planKur(this.icerik, this.oyuncuKimlikleri(), this.ayarlar.turSayisi, this.tohum, this.kullanilanSorular);
    for (const t of this.plan.turlar) this.kullanilanSorular.add(t.soruId);
    this.istatistik.clear();
    for (const o of this.oyuncular.keys()) this.istatistik.set(o, { id: o, puan: 0, oy: 0, rozet: 0, kandirma: 0, dogruTahmin: 0 });
    this.destan = [];
    this.final = undefined;
    this.turNo = 0;
    this.tur = undefined;
    this.faz = "kadro";
    this.zamanla(this.sureler.kadroMs, () => this.turBaslat(0));
    this.dokun();
  }

  cevap(id: string, ham: unknown): void {
    const tur = this.tur;
    if (this.faz !== "yaz" || !tur) throw new OdaHatasi("Yazma süresi bitti");
    if (!this.oyuncular.has(id)) throw new OdaHatasi("Bu odada değilsin");
    const metin = cevapTemizle(ham);
    const onceki = tur.cevaplar.get(id);
    tur.cevaplar.set(id, { id: onceki?.id ?? rastgeleKimlik(6), yazanId: id, metin });
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  oy(id: string, secim: unknown): void {
    const tur = this.tur;
    if (this.faz !== "oyla" || !tur) throw new OdaHatasi("Oylama bitti");
    if (typeof secim !== "string") throw new OdaHatasi("Seçim geçersiz");
    if (!this.secenekler(id).some((s) => s.id === secim)) throw new OdaHatasi("Bunu seçemezsin");
    tur.oylar[id] = secim;
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  /** Oda sahibi bu fazı beklemeden bitirir. */
  gec(id: string): void {
    this.hostMu(id);
    if (this.faz === "kadro") this.turBaslat(0);
    else if (this.faz === "yaz") this.oylamayaGec();
    else if (this.faz === "oyla") this.sonucla();
    else if (this.faz === "sonuc") this.sonrakiTur();
  }

  lobiyeDon(id: string): void {
    this.hostMu(id);
    if (this.faz === "lobi") return;
    this.zamanlayiciTemizle();
    this.botlariDurdur();
    this.tur = undefined;
    this.plan = undefined;
    this.final = undefined;
    this.destan = [];
    this.faz = "lobi";
    for (const o of [...this.oyuncular.values()]) if (!o.bot && !o.bagli) this.oyuncular.delete(o.id);
    this.dokun();
  }

  private turBaslat(i: number): void {
    const plan = this.plan?.turlar[i];
    if (!plan) return this.bitir();
    this.turNo = i;
    this.tur = {
      plan,
      soru: soruMetni(this.icerik, plan.tur, plan.soruId),
      cevaplar: new Map(),
      oylar: {},
      secenekler: new Map(),
    };
    if (plan.tur === "kimYapar") {
      this.faz = "oyla";
      this.zamanla(this.sureler.oylaMs, () => this.sonucla());
      this.botlarOylasin();
    } else {
      this.faz = "yaz";
      this.zamanla(this.sureler.yazMs, () => this.oylamayaGec());
      this.botlarYazsin();
    }
    this.dokun();
  }

  private oylamayaGec(): void {
    const tur = this.tur;
    if (this.faz !== "yaz" || !tur) return;
    this.botlariDurdur();
    const rng = Rng.tohumdan(`${this.tohum}/${this.turNo}`);
    const cevaplar = [...tur.cevaplar.values()];
    if (tur.plan.tur === "doldur") {
      // Az cevap geldiyse oylama boş kalmasın: yolun kendi cevaplarıyla tamamla (puanı kimseye yazılmaz).
      const yazilan = new Set(cevaplar.map((c) => c.metin));
      const dolgu = rng.catal("dolgu").karistir(this.icerik.botCevaplari.filter((m) => !yazilan.has(m)));
      while (cevaplar.length < 3 && dolgu.length) {
        const c = { id: rastgeleKimlik(6), yazanId: YOL, metin: dolgu.pop() as string };
        cevaplar.push(c);
        tur.cevaplar.set(c.id, c);
      }
      for (const o of this.oyuncular.values()) {
        tur.secenekler.set(o.id, oylamaSecenekleri(cevaplar, o.id, EN_COK_SECENEK, `${this.tohum}/${this.turNo}`));
      }
    } else {
      const gercek = cevaplar.filter((c) => this.oyuncular.has(c.yazanId));
      if (gercek.length === 0) {
        this.duyuru?.("Kimse yazmadı, bu durağı geçiyoruz");
        return this.turBaslat(this.turNo + 1);
      }
      const insan = gercek.filter((c) => !this.oyuncular.get(c.yazanId)?.bot);
      tur.gosterilen = rng.catal("goster").sec(insan.length ? insan : gercek);
    }
    this.faz = "oyla";
    this.zamanla(this.sureler.oylaMs, () => this.sonucla());
    this.botlarOylasin();
    this.dokun();
    this.ilerlemeyiKontrolEt();
  }

  private sonucla(): void {
    const tur = this.tur;
    if (this.faz !== "oyla" || !tur) return;
    this.botlariDurdur();
    const ad = (id: string) => this.oyuncular.get(id)?.ad ?? "Biri";
    const ikiKat = tur.plan.ikiKat;
    const rng = Rng.tohumdan(`${this.tohum}/${this.turNo}/destan`);
    let cikti: TurCikti;
    if (tur.plan.tur === "doldur") {
      cikti = doldurSonucu([...tur.cevaplar.values()], tur.oylar, ikiKat);
      if (cikti.sonuc.tur === "doldur") {
        for (const c of cikti.sonuc.cevaplar) this.ista(c.yazanId, (s) => (s.oy += c.oy));
        const birinci = cikti.sonuc.cevaplar[0];
        if (birinci && birinci.oy > 0 && birinci.yazanId !== YOL) {
          tur.destanSatiri = doldurDestani(tur.soru, birinci.metin, ad(birinci.yazanId));
        }
      }
    } else if (tur.plan.tur === "kimYapar") {
      const soru = this.icerik.kimYapar.find((s) => s.id === tur.plan.soruId);
      cikti = kimYaparSonucu(tur.oylar, soru?.rozet ?? "", ikiKat);
      if (cikti.sonuc.tur === "kimYapar" && cikti.sonuc.kazananIdler.length && soru) {
        for (const k of cikti.sonuc.kazananIdler) this.ista(k, (s) => s.rozet++);
        tur.destanSatiri = kimYaparDestani(soru.destan, cikti.sonuc.kazananIdler.map(ad));
      }
    } else {
      const g = tur.gosterilen as Cevap;
      const digerleri = [...tur.cevaplar.values()].filter((c) => c.id !== g.id).map((c) => c.metin);
      cikti = kimYazdiSonucu(g.yazanId, g.metin, tur.oylar, rng.catal("diger").karistir(digerleri).slice(0, 6), ikiKat);
      if (cikti.sonuc.tur === "kimYazdi") {
        const { kandirilan, dogruBilenler } = cikti.sonuc;
        this.ista(g.yazanId, (s) => (s.kandirma += kandirilan));
        for (const b of dogruBilenler) this.ista(b, (s) => s.dogruTahmin++);
      }
      tur.destanSatiri = itirafDestani(rng.sec(this.icerik.itiraflar), ad(g.yazanId), g.metin);
    }
    delete cikti.puanlar[YOL];
    for (const [id, p] of Object.entries(cikti.puanlar)) this.ista(id, (s) => (s.puan += p));
    tur.cikti = cikti;
    if (tur.destanSatiri) this.destan.push(tur.destanSatiri);
    this.faz = "sonuc";
    this.zamanla(this.sureler.sonucMs, () => this.sonrakiTur());
    this.dokun();
  }

  private sonrakiTur(): void {
    if (this.faz !== "sonuc") return;
    this.turBaslat(this.turNo + 1);
  }

  private bitir(): void {
    this.zamanlayiciTemizle();
    this.botlariDurdur();
    const ist = [...this.istatistik.values()].filter((s) => this.oyuncular.has(s.id));
    const siralama = [...ist].sort((a, b) => b.puan - a.puan).map((s) => s.id);
    this.final = {
      destan: [this.plan?.acilis ?? "", ...this.destan, this.plan?.kapanis ?? ""].filter(Boolean),
      oduller: odulleriHesapla(ist),
      siralama,
    };
    this.tur = undefined;
    this.faz = "final";
    this.dokun();
  }

  private ista(id: string, f: (s: OyuncuIstatistigi) => void): void {
    const s = this.istatistik.get(id);
    if (s) f(s);
  }

  // ---------- Botlar ----------

  private botGecikmesi(): number {
    return this.sureler.botGecikmeMs * (0.4 + Math.random() * 1.2);
  }

  private botlarYazsin(): void {
    this.botlariDurdur();
    for (const o of this.oyuncular.values()) {
      if (!o.bot) continue;
      const t = setTimeout(() => {
        const tur = this.tur;
        if (this.faz !== "yaz" || !tur || tur.cevaplar.has(o.id)) return;
        const kullanilan = new Set([...tur.cevaplar.values()].map((c) => c.metin));
        const bos = this.icerik.botCevaplari.filter((c) => !kullanilan.has(c));
        const metin = bos[Math.floor(Math.random() * bos.length)] ?? this.icerik.botCevaplari[0] ?? "…";
        tur.cevaplar.set(o.id, { id: rastgeleKimlik(6), yazanId: o.id, metin });
        this.dokun();
        this.ilerlemeyiKontrolEt();
      }, this.botGecikmesi());
      this.botZamanlayicilari.push(t);
    }
  }

  private botlarOylasin(): void {
    this.botlariDurdur();
    for (const o of this.oyuncular.values()) {
      if (!o.bot) continue;
      const t = setTimeout(() => {
        const tur = this.tur;
        if (this.faz !== "oyla" || !tur || tur.oylar[o.id]) return;
        const secenekler = this.secenekler(o.id);
        const s = secenekler[Math.floor(Math.random() * secenekler.length)];
        if (!s) return;
        tur.oylar[o.id] = s.id;
        this.dokun();
        this.ilerlemeyiKontrolEt();
      }, this.botGecikmesi());
      this.botZamanlayicilari.push(t);
    }
  }

  private botlariDurdur(): void {
    for (const t of this.botZamanlayicilari) clearTimeout(t);
    this.botZamanlayicilari = [];
  }

  // ---------- Yardımcılar ----------

  /** Oyuncunun bu oylamada seçebilecekleri. */
  private secenekler(id: string): SecenekOzeti[] {
    const tur = this.tur;
    if (!tur || this.faz !== "oyla") return [];
    if (tur.plan.tur === "doldur") {
      return (tur.secenekler.get(id) ?? []).map((c) => ({ id: c.id, metin: c.metin }));
    }
    if (tur.plan.tur === "kimYazdi" && tur.gosterilen?.yazanId === id) return [];
    return [...this.oyuncular.values()].filter((o) => o.id !== id).map((o) => ({ id: o.id, metin: o.ad }));
  }

  private fazdaTamam(id: string): boolean {
    const tur = this.tur;
    if (!tur) return false;
    if (this.faz === "yaz") return tur.cevaplar.has(id);
    if (this.faz === "oyla") return Boolean(tur.oylar[id]) || this.secenekler(id).length === 0;
    return false;
  }

  /** Herkes yazdıysa ya da oyladıysa süreyi beklemeden ilerler. */
  private ilerlemeyiKontrolEt(): void {
    if (this.faz !== "yaz" && this.faz !== "oyla") return;
    const aktif = this.aktifler();
    if (aktif.length === 0 || !aktif.every((o) => this.fazdaTamam(o.id))) return;
    if (this.faz === "yaz") this.oylamayaGec();
    else this.sonucla();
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

  private turGorunumu(oyuncuId: string): TurGorunumu | undefined {
    const tur = this.tur;
    if (!tur || !this.plan) return undefined;
    const g: TurGorunumu = {
      no: this.turNo + 1,
      toplam: this.plan.turlar.length,
      tur: tur.plan.tur,
      durak: tur.plan.durak,
      soru: tur.soru,
      ikiKat: tur.plan.ikiKat,
    };
    const benim = tur.cevaplar.get(oyuncuId);
    if (benim) g.benimCevabim = benim.metin;
    if (tur.gosterilen && this.faz !== "yaz") g.gosterilen = tur.gosterilen.metin;
    if (this.faz === "oyla") {
      g.secenekler = this.secenekler(oyuncuId);
      if (tur.plan.tur === "kimYazdi" && tur.gosterilen?.yazanId === oyuncuId) g.oyVeremem = true;
    }
    if (tur.oylar[oyuncuId]) g.benimOyum = tur.oylar[oyuncuId];
    if (this.faz === "sonuc" && tur.cikti) {
      g.sonuc = tur.cikti.sonuc;
      g.puanlar = tur.cikti.puanlar;
      if (tur.destanSatiri) g.destanSatiri = tur.destanSatiri;
    }
    return g;
  }

  /** Bir oyuncuya özel görünüm: oylama sürerken kimin ne yazdığı görünmez. */
  gorunum(oyuncuId: string): OdaGorunumu {
    const ben = this.oyuncular.get(oyuncuId);
    const oyunda = this.faz !== "lobi";
    const g: OdaGorunumu = {
      kod: this.kod,
      faz: this.faz,
      ayarlar: { ...this.ayarlar },
      oyuncular: [...this.oyuncular.values()].map((o) => {
        const unvan = oyunda ? this.plan?.unvanlar[o.id] : undefined;
        return {
          id: o.id,
          ad: o.ad,
          bagli: o.bagli,
          bot: o.bot,
          host: o.id === this.hostId,
          puan: oyunda ? (this.istatistik.get(o.id)?.puan ?? 0) : 0,
          renk: o.renk,
          emoji: o.emoji,
          ...(unvan ? { unvan } : {}),
          tamam: this.fazdaTamam(o.id),
        };
      }),
      ben: { id: oyuncuId, ad: ben?.ad ?? "", host: oyuncuId === this.hostId },
    };
    if (this.bitis) {
      g.kalanMs = Math.max(0, this.bitis - Date.now());
      g.sureMs = this.sure;
    }
    const tur = this.turGorunumu(oyuncuId);
    if (tur) g.tur = tur;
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

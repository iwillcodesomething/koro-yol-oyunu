/**
 * Bir oyun odası: oyuncular, faz geçişleri, zamanlayıcılar ve botlar.
 * Oyun kuralları motorda; oda yalnızca akışı ve bağlantıları yönetir.
 */
import {
  eksikleriDoldur,
  hamleKaydet,
  MotorHatasi,
  oyunOlustur,
  rastgeleHamle,
  sonrakiTur,
  turuCoz,
  EN_AZ_TUR,
  EN_COK_TUR,
  type Icerik,
  type OyunDurumu,
} from "@yol/motor";
import {
  AD_UZUNLUGU,
  EN_AZ_OYUNCU,
  EN_COK_OYUNCU,
  type KarakterOzeti,
  type OdaFazi,
  type OdaGorunumu,
  type Yanit,
} from "@yol/protokol";
import { rastgeleKimlik } from "./kimlik";
import { kufurluMu } from "./kufur";

export interface Sureler {
  tanismaMs: number;
  secimMs: number;
  botGecikmeMs: number;
}

export const VARSAYILAN_SURELER: Sureler = { tanismaMs: 45_000, secimMs: 30_000, botGecikmeMs: 1_500 };

interface OyuncuKaydi {
  id: string;
  ad: string;
  bot: boolean;
  bagli: boolean;
}

const BOT_ADLARI = [
  "Bot Bülent", "Bot Selin", "Bot Nihat", "Bot Zerrin", "Bot Cemil", "Bot Füsun", "Bot Rıza", "Bot Leman",
  "Bot Halit", "Bot Nermin", "Bot Sabri", "Bot Gönül",
];

export class OdaHatasi extends Error {}

/** Adı temizler: boşlukları sadeleştirir, uzunluğu sınırlar, küfrü reddeder. */
export function adTemizle(hamAd: unknown): string {
  if (typeof hamAd !== "string") throw new OdaHatasi("Ad geçersiz");
  // eslint-disable-next-line no-control-regex -- görünmez kontrol karakterlerini bilerek siliyoruz
  const ad = hamAd.replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, AD_UZUNLUGU).trim();
  if (ad.length < 1) throw new OdaHatasi("Bir ad yazmalısın");
  if (kufurluMu(ad)) throw new OdaHatasi("Bu ad kullanılamaz, başka bir ad dene");
  return ad;
}

export class Oda {
  readonly olusturma = Date.now();
  hostId: string;
  faz: OdaFazi = "lobi";
  ayarlar = { turSayisi: 6 };
  oyun?: OyunDurumu;
  sonEtkinlik = Date.now();

  private readonly oyuncular = new Map<string, OyuncuKaydi>();
  private readonly hazir = new Set<string>();
  private bitis?: number;
  private zamanlayici?: ReturnType<typeof setTimeout>;
  private botZamanlayicilari: ReturnType<typeof setTimeout>[] = [];
  private oyunSayaci = 0;

  constructor(
    readonly kod: string,
    hostId: string,
    hostAdi: string,
    private readonly icerik: Icerik,
    private readonly sureler: Sureler,
    private readonly degisti: (oda: Oda) => void,
  ) {
    this.hostId = hostId;
    this.oyuncular.set(hostId, { id: hostId, ad: adTemizle(hostAdi), bot: false, bagli: true });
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
      // Lobideyken adını değiştirebilir; oyun sırasında karakteri sabit kalsın diye ad da sabit.
      if (this.faz === "lobi") mevcut.ad = this.essizAd(adTemizle(hamAd), id);
      this.dokun();
      return;
    }
    if (this.faz !== "lobi") throw new OdaHatasi("Oyun başladı. Bu oyun bitince katılabilirsin.");
    if (this.oyuncular.size >= EN_COK_OYUNCU) throw new OdaHatasi("Oda dolu");
    this.oyuncular.set(id, { id, ad: this.essizAd(adTemizle(hamAd)), bot: false, bagli: true });
    this.dokun();
  }

  baglantiKoptu(id: string): void {
    const o = this.oyuncular.get(id);
    if (!o) return;
    o.bagli = false;
    if (this.faz === "lobi") {
      // Lobide bağlantısı kopan oyuncu listede kalır (sayfayı yenileyebilir); ayrılırsa silinir.
    }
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
    if (id !== this.hostId) throw new OdaHatasi("Bunu yalnızca oda sahibi yapabilir");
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
    const botId = `bot-${rastgeleKimlik()}`;
    this.oyuncular.set(botId, { id: botId, ad, bot: true, bagli: true });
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

  baslat(id: string): void {
    this.hostMu(id);
    if (this.faz !== "lobi") throw new OdaHatasi("Oyun zaten başladı");
    if (this.oyuncular.size < EN_AZ_OYUNCU) throw new OdaHatasi(`En az ${EN_AZ_OYUNCU} oyuncu gerekiyor (bot ekleyebilirsin)`);
    this.oyunSayaci++;
    const tohum = `${this.kod}-${this.oyunSayaci}-${rastgeleKimlik()}`;
    this.oyun = oyunOlustur(
      this.icerik,
      { tohum, turSayisi: this.ayarlar.turSayisi },
      [...this.oyuncular.values()].map((o) => ({ id: o.id, ad: o.ad })),
    );
    this.hazir.clear();
    for (const o of this.oyuncular.values()) if (o.bot) this.hazir.add(o.id);
    this.faz = "tanisma";
    this.zamanla(this.sureler.tanismaMs, () => this.secimiBaslat());
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  hazirim(id: string): void {
    if (this.faz !== "tanisma" || !this.oyuncular.has(id)) return;
    this.hazir.add(id);
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  hamle(id: string, kartId: unknown, hedefId: unknown): void {
    if (this.faz !== "secim" || !this.oyun) throw new OdaHatasi("Şu an hamle yapılamaz");
    if (typeof kartId !== "string" || typeof hedefId !== "string") throw new OdaHatasi("Hamle geçersiz");
    try {
      this.oyun = hamleKaydet(this.oyun, id, { kartId, hedefId });
    } catch (e) {
      if (e instanceof MotorHatasi) throw new OdaHatasi(e.message);
      throw e;
    }
    this.ilerlemeyiKontrolEt();
    this.dokun();
  }

  devam(id: string): void {
    this.hostMu(id);
    if (this.faz !== "hikaye" || !this.oyun) return;
    this.oyun = sonrakiTur(this.icerik, this.oyun);
    if (this.oyun.faz === "bitti") {
      this.faz = "bitti";
      this.zamanlayiciTemizle();
    } else {
      this.secimFazinaGir();
    }
    this.dokun();
  }

  lobiyeDon(id: string): void {
    this.hostMu(id);
    if (this.faz !== "bitti") return;
    this.faz = "lobi";
    this.oyun = undefined;
    this.hazir.clear();
    // Bağlantısı kopmuş insan oyuncular lobiden çıkarılır.
    for (const o of [...this.oyuncular.values()]) if (!o.bot && !o.bagli) this.oyuncular.delete(o.id);
    this.dokun();
  }

  private secimiBaslat(): void {
    if (this.faz !== "tanisma") return;
    this.secimFazinaGir();
    this.dokun();
  }

  private secimFazinaGir(): void {
    this.faz = "secim";
    this.zamanla(this.sureler.secimMs, () => this.turuBitir());
    this.botlariOynat();
  }

  private botlariOynat(): void {
    for (const t of this.botZamanlayicilari) clearTimeout(t);
    this.botZamanlayicilari = [];
    const oyun = this.oyun;
    if (!oyun) return;
    for (const o of this.oyuncular.values()) {
      if (!o.bot) continue;
      const gecikme = this.sureler.botGecikmeMs * (0.5 + Math.random() * 1.5);
      const t = setTimeout(() => {
        if (this.faz !== "secim" || !this.oyun || this.oyun.hamleler[o.id]) return;
        this.oyun = hamleKaydet(this.oyun, o.id, rastgeleHamle(this.oyun, o.id), true);
        this.ilerlemeyiKontrolEt();
        this.dokun();
      }, gecikme);
      this.botZamanlayicilari.push(t);
    }
  }

  private turuBitir(): void {
    if (this.faz !== "secim" || !this.oyun) return;
    this.oyun = turuCoz(this.icerik, eksikleriDoldur(this.oyun));
    this.faz = "hikaye";
    this.zamanlayiciTemizle();
    this.dokun();
  }

  /** Herkes hazırsa ya da herkes seçtiyse süreyi beklemeden ilerler. */
  private ilerlemeyiKontrolEt(): void {
    const aktif = [...this.oyuncular.values()].filter((o) => o.bot || o.bagli);
    if (this.faz === "tanisma") {
      if (aktif.length > 0 && aktif.every((o) => this.hazir.has(o.id))) this.secimiBaslat();
    } else if (this.faz === "secim" && this.oyun) {
      const oyun = this.oyun;
      if (aktif.length > 0 && aktif.every((o) => oyun.hamleler[o.id])) this.turuBitir();
    }
  }

  private zamanla(ms: number, is: () => void): void {
    this.zamanlayiciTemizle();
    this.bitis = Date.now() + ms;
    this.zamanlayici = setTimeout(is, ms);
  }

  private zamanlayiciTemizle(): void {
    if (this.zamanlayici) clearTimeout(this.zamanlayici);
    this.zamanlayici = undefined;
    this.bitis = undefined;
  }

  kapat(): void {
    this.zamanlayiciTemizle();
    for (const t of this.botZamanlayicilari) clearTimeout(t);
    this.botZamanlayicilari = [];
  }

  private dokun(): void {
    this.sonEtkinlik = Date.now();
    this.degisti(this);
  }

  // ---------- Görünüm ----------

  private karakterOzeti(oyuncuId: string): KarakterOzeti | undefined {
    const o = this.oyun?.oyuncular.find((x) => x.id === oyuncuId);
    if (!o) return undefined;
    const a = this.icerik.arketipler.find((x) => x.id === o.karakter.arketipId);
    const t = this.icerik.tuhafliklar.find((x) => x.id === o.karakter.tuhaflikId);
    return { arketip: a?.ad ?? "?", emoji: a?.emoji ?? "🙂", tuhaflik: t?.metin ?? "" };
  }

  private gizliHedef(oyuncuId: string): string {
    const o = this.oyun?.oyuncular.find((x) => x.id === oyuncuId);
    return this.icerik.gizliHedefler.find((h) => h.id === o?.karakter.hedefId)?.metin ?? "";
  }

  /** Bir oyuncuya özel görünüm: başkalarının gizli hedefleri ve seçimleri yer almaz. */
  gorunum(oyuncuId: string): OdaGorunumu {
    const oyun = this.oyun;
    const ben = this.oyuncular.get(oyuncuId);
    const ad = (id: string) => this.oyuncular.get(id)?.ad ?? oyun?.oyuncular.find((o) => o.id === id)?.ad ?? "?";
    const eylem = (id: string) => this.icerik.eylemler.find((e) => e.id === id);
    const senaryo = oyun ? this.icerik.senaryolar.find((s) => s.id === oyun.senaryoId) : undefined;
    const oyunda = oyun && this.faz !== "lobi";

    const g: OdaGorunumu = {
      kod: this.kod,
      faz: this.faz,
      ayarlar: { ...this.ayarlar },
      kalanMs: this.bitis ? Math.max(0, this.bitis - Date.now()) : undefined,
      oyuncular: [...this.oyuncular.values()].map((o) => ({
        id: o.id,
        ad: o.ad,
        bagli: o.bagli,
        bot: o.bot,
        host: o.id === this.hostId,
        hazir: this.hazir.has(o.id),
        secimYapti: Boolean(oyun?.hamleler[o.id]),
        puan: oyun?.oyuncular.find((x) => x.id === o.id)?.puan ?? 0,
        karakter: oyunda ? this.karakterOzeti(o.id) : undefined,
      })),
      ben: {
        id: oyuncuId,
        ad: ben?.ad ?? "",
        host: oyuncuId === this.hostId,
      },
    };

    if (oyunda && oyun) {
      const k = this.karakterOzeti(oyuncuId);
      if (k) g.ben.karakter = { ...k, gizliHedef: this.gizliHedef(oyuncuId) };
      if (oyun.tur === 1) g.giris = oyun.hikaye.find((h) => h.tip === "giris")?.metin;
      if (this.faz === "secim" || this.faz === "hikaye") {
        g.sahne = {
          ad: oyun.sahne.ad,
          metin: oyun.sahne.metin,
          duygu: oyun.sahne.duygu,
          zaman: oyun.sahne.zaman,
          emojiler: oyun.sahne.emojiler,
          senaryoId: oyun.senaryoId,
          senaryoAd: senaryo?.ad ?? "",
          tur: oyun.tur,
          turSayisi: oyun.turSayisi,
        };
      }
      if (this.faz === "secim") {
        g.ben.el = (oyun.eller[oyuncuId] ?? []).map((id) => {
          const e = eylem(id);
          return { id, ad: e?.ad ?? id, emoji: e?.emoji ?? "❔", aciklama: e?.aciklama ?? "" };
        });
        const secim = oyun.hamleler[oyuncuId];
        if (secim) g.ben.secim = { kartId: secim.kartId, hedefId: secim.hedefId };
      }
      if (this.faz === "hikaye") {
        const son = oyun.gecmis[oyun.gecmis.length - 1];
        if (son) {
          g.sonBolum = {
            tur: son.tur,
            metin: son.bolum,
            hamleler: son.hamleler.map((h) => ({
              yapanId: h.yapanId,
              yapanAd: ad(h.yapanId),
              hedefAd: ad(h.hedefId),
              eylemAd: eylem(h.eylemId)?.ad ?? h.eylemId,
              emoji: eylem(h.eylemId)?.emoji ?? "❔",
              sonuc: h.sonuc,
              puanYapan: h.puanYapan,
              puanHedef: h.puanHedef,
              otomatik: h.otomatik,
            })),
          };
        }
      }
      if (this.faz === "bitti" && oyun.sonuc) {
        g.sonuc = {
          senaryoAd: senaryo?.ad ?? "",
          final: oyun.sonuc.final,
          siralama: oyun.sonuc.siralama.map((s) => ({
            id: s.id,
            ad: ad(s.id),
            puan: s.puan,
            karakter: this.karakterOzeti(s.id) ?? { arketip: "?", emoji: "🙂", tuhaflik: "" },
            gizliHedef: this.gizliHedef(s.id),
            hedefTamam: s.hedefTamam,
            hedefBonusu: s.hedefBonusu,
          })),
          hikaye: oyun.hikaye.map((h) => ({ ...h })),
        };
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
    return { tamam: false, hata: "Beklenmeyen bir hata oldu" };
  }
}

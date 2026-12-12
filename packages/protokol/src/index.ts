/**
 * İstemci–sunucu mesaj tipleri. Yalnızca tipler; çalışma zamanında kod yok.
 */

export type OdaFazi = "lobi" | "tanisma" | "secim" | "hikaye" | "bitti";
export type Duygu = "gergin" | "komik" | "zafer" | "felaket";
export type Zaman = "gece" | "gunduz";

export const EN_AZ_OYUNCU = 4;
export const EN_COK_OYUNCU = 40;
export const AD_UZUNLUGU = 16;

export interface KarakterOzeti {
  arketip: string;
  emoji: string;
  tuhaflik: string;
}

export interface OyuncuOzeti {
  id: string;
  ad: string;
  bagli: boolean;
  bot: boolean;
  host: boolean;
  /** Tanışma fazında "Hazırım" dedi mi? */
  hazir: boolean;
  /** Seçim fazında hamlesini yaptı mı? (ne seçtiği gizli) */
  secimYapti: boolean;
  puan: number;
  karakter?: KarakterOzeti;
}

export interface KartGorunumu {
  id: string;
  ad: string;
  emoji: string;
  aciklama: string;
}

export interface SahneGorunumu {
  ad: string;
  metin: string;
  duygu: Duygu;
  zaman: Zaman;
  emojiler: string[];
  senaryoId: string;
  senaryoAd: string;
  tur: number;
  turSayisi: number;
}

export interface HamleOzeti {
  yapanId: string;
  yapanAd: string;
  hedefAd: string;
  eylemAd: string;
  emoji: string;
  sonuc: "basari" | "ters";
  puanYapan: number;
  puanHedef: number;
  otomatik: boolean;
}

export interface BenimGorunumum {
  id: string;
  ad: string;
  host: boolean;
  karakter?: KarakterOzeti & { gizliHedef: string };
  el?: KartGorunumu[];
  secim?: { kartId: string; hedefId: string };
}

export interface SiralamaGorunumu {
  id: string;
  ad: string;
  puan: number;
  karakter: KarakterOzeti;
  gizliHedef: string;
  hedefTamam: boolean;
  hedefBonusu: number;
}

export interface HikayeParcasiGorunumu {
  tur: number;
  tip: "giris" | "sahne" | "bolum" | "final";
  metin: string;
}

export interface SonucGorunumu {
  senaryoAd: string;
  final: string;
  siralama: SiralamaGorunumu[];
  hikaye: HikayeParcasiGorunumu[];
}

export interface OdaGorunumu {
  kod: string;
  faz: OdaFazi;
  ayarlar: { turSayisi: number };
  oyuncular: OyuncuOzeti[];
  /** Geçerli fazın süresinden kalan milisaniye (yoksa süre yok). */
  kalanMs?: number;
  ben: BenimGorunumum;
  /** Oyunun girişi (1. turda gösterilir). */
  giris?: string;
  sahne?: SahneGorunumu;
  sonBolum?: { tur: number; metin: string; hamleler: HamleOzeti[] };
  sonuc?: SonucGorunumu;
}

export interface Yanit {
  tamam: boolean;
  hata?: string;
  kod?: string;
}

export interface IstemciOlaylari {
  "oda:olustur": (veri: { ad: string; oyuncuId: string }, cb: (y: Yanit) => void) => void;
  "oda:katil": (veri: { kod: string; ad: string; oyuncuId: string }, cb: (y: Yanit) => void) => void;
  "oda:ayar": (veri: { turSayisi: number }) => void;
  "oda:botEkle": () => void;
  "oda:botCikar": () => void;
  "oda:ayril": () => void;
  "oyun:baslat": (cb: (y: Yanit) => void) => void;
  "oyun:hazir": () => void;
  "oyun:hamle": (veri: { kartId: string; hedefId: string }, cb: (y: Yanit) => void) => void;
  "oyun:devam": () => void;
  "oyun:lobiyeDon": () => void;
}

export interface SunucuOlaylari {
  durum: (g: OdaGorunumu) => void;
  bildirim: (b: { metin: string }) => void;
}
export * from "./tasima";

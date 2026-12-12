/**
 * İstemci–sunucu mesaj tipleri ve sabitleri.
 *
 * İki mod var:
 * - hain: "Hain Kim". Herkes gizli kelimeyi görür, hain(ler) görmez. İpuçları sesli verilir,
 *   telefon yalnız kartı, sırayı ve oylamayı tutar. El: anons → kart → ipucu → oy → (tahmin) → acilis.
 * - sarki: "Şarkı Savaşı". Takımlar sırayla, ekrandaki kelime geçen bir şarkıdan dize söyler, öbür
 *   takımlar hakemdir. El: anons → (sira ↔ hakem)… → acilis. Mırıldan eli: anons → mirildan → acilis.
 */

export type Mod = "hain" | "sarki";

export type OdaFazi =
  | "lobi"
  | "anons"
  | "kart"
  | "ipucu"
  | "oy"
  | "tahmin"
  | "acilis"
  | "sira"
  | "hakem"
  | "mirildan"
  | "final";

export const EN_AZ_OYUNCU = 3;
export const EN_COK_OYUNCU = 40;
export const AD_UZUNLUGU = 16;
export const KELIME_UZUNLUGU = 22;
/** Bir oyuncunun lobide ekleyebileceği kendi kelimesi. */
export const KISI_BASI_KELIME = 5;
export const EN_COK_EL = 10;
export const EN_AZ_EL = 3;
export const VARSAYILAN_EL = 5;
export const EN_COK_GRUP = 4;

/** Takım/masa adları. Renkleri istemci verir; sıra aynıdır. */
export const GRUPLAR = [
  { ad: "Kırmızı", cogul: "Kırmızılar" },
  { ad: "Mavi", cogul: "Maviler" },
  { ad: "Sarı", cogul: "Sarılar" },
  { ad: "Yeşil", cogul: "Yeşiller" },
] as const;

export interface Ayarlar {
  mod: Mod;
  /** Hain Kim'de masa, Şarkı Savaşı'nda takım sayısı. */
  grupSayisi: number;
  elSayisi: number;
}

export interface OyuncuOzeti {
  id: string;
  ad: string;
  bagli: boolean;
  bot: boolean;
  host: boolean;
  puan: number;
  emoji: string;
  grup: number;
  /** Bu fazda yapacağını yaptı mı (kartı gördü, hazır, oy verdi…). */
  tamam: boolean;
}

export type HainRolu = "koylu" | "hain" | "izleyici";

export interface HainMasaSonucu {
  masa: number;
  kelime: string;
  kategori: string;
  hainler: string[];
  /** Yakalanan hainler. */
  yakalananlar: string[];
  /** En çok oy alan ama hain olmayanlar. */
  suclananlar: string[];
  /** Oyuncu kimliği → aldığı oy. */
  oylar: Record<string, number>;
  /** Yakalanan hainin tahmini. */
  tahminler: Record<string, { secim?: string; dogru: boolean }>;
}

export interface HainGorunumu {
  masa: number;
  /** Masadakiler, ipucu sırasıyla. */
  sira: string[];
  rol: HainRolu;
  /** Köylüye gizli kelime. */
  kelime?: string;
  kategori: string;
  hainSayisi: number;
  /** Bu oyuncu tahmin ediyor (yakalanan hain). */
  tahminEdiyor?: boolean;
  tahminSecenekleri?: string[];
  benimOyum?: string;
  benimTahminim?: string;
  sonuclar?: HainMasaSonucu[];
}

export type HakemOyu = "evet" | "hayir";

export interface SarkiGorunumu {
  tur: "kelime" | "mirildan";
  /** Kelime eli: söylenecek kelime. */
  kelime?: string;
  /** Sırası gelen takım. */
  sira?: number;
  /** Bu kelimeden düşmemiş takımlar. */
  ayakta: number[];
  /** Bu kelimede geçerli sayılan dizeler (takım başına). */
  dizeler: number[];
  dongu: number;
  /** Hakemlik: oy verebilirim. */
  hakemim?: boolean;
  hakemOyum?: HakemOyu;
  hakem?: { evet: number; hayir: number; toplam: number };
  /** Son olay: "Maviler yandı", "Kırmızılar geçti"… */
  sonOlay?: { metin: string; iyi: boolean; anahtar: number };
  /** Mırıldan: takımımda mırıldanan. */
  mirildanan?: string;
  /** Yalnız mırıldanana: şarkı. */
  sarki?: { ad: string; sanatci: string };
  /** Mırıldan: bu elde takım başına bilinen. */
  bilinen: number[];
  /** Açılış: bu eli kazanan takım(lar). */
  kazananlar?: number[];
}

export interface Odul {
  baslik: string;
  aciklama: string;
  emoji: string;
  oyuncuId: string;
}

export interface FinalGorunumu {
  mod: Mod;
  /** Puana göre sıralı oyuncu kimlikleri. */
  siralama: string[];
  /** Şarkı Savaşı: puana göre sıralı takımlar. */
  takimSiralama: number[];
  oduller: Odul[];
}

export interface ElBilgisi {
  no: number;
  toplam: number;
  ikiKat: boolean;
  mod: Mod;
  tur: "hain" | "kelime" | "mirildan";
}

export interface OdaGorunumu {
  kod: string;
  faz: OdaFazi;
  ayarlar: Ayarlar;
  /** Bu fazın kalan süresi (sunucu saatinden bağımsız). */
  kalanMs?: number;
  sureMs?: number;
  oyuncular: OyuncuOzeti[];
  ben: { id: string; ad: string; host: boolean; grup: number };
  /** Takım puanları (Şarkı Savaşı). */
  takimPuanlari: number[];
  el?: ElBilgisi;
  hain?: HainGorunumu;
  sarki?: SarkiGorunumu;
  /** Bu elde kim kaç puan aldı (açılışta). */
  elPuanlari?: Record<string, number>;
  final?: FinalGorunumu;
  ozelKelimeSayisi: number;
  benimKelimelerim: string[];
}

export interface Yanit {
  tamam: boolean;
  hata?: string;
  kod?: string;
}

export interface IstemciOlaylari {
  "oda:olustur": (veri: { ad: string; oyuncuId: string }, cb: (y: Yanit) => void) => void;
  "oda:katil": (veri: { kod: string; ad: string; oyuncuId: string }, cb: (y: Yanit) => void) => void;
  "oda:ayar": (veri: Partial<Ayarlar>) => void;
  /** Kendi takımını/masanı seç. */
  "oda:grup": (veri: { grup: number }) => void;
  /** Oda sahibi: grupları karıştırıp eşitle. */
  "oda:karistir": () => void;
  "oda:kelime": (veri: { kelime: string }, cb: (y: Yanit) => void) => void;
  "oda:kelimeSil": (veri: { kelime: string }) => void;
  "oda:botEkle": () => void;
  "oda:botCikar": () => void;
  "oda:ayril": () => void;
  "oyun:baslat": (cb: (y: Yanit) => void) => void;
  /** Kartı gördüm / ipuçları bitti, oylamaya hazırım. */
  "oyun:hazir": () => void;
  /** Hain Kim oyu: oyuncu kimliği. */
  "oyun:oy": (veri: { secim: string }, cb: (y: Yanit) => void) => void;
  /** Yakalanan hainin kelime tahmini. */
  "oyun:tahmin": (veri: { kelime: string }, cb: (y: Yanit) => void) => void;
  /** Şarkı Savaşı: takımımız söyledi. */
  "oyun:soyledik": () => void;
  "oyun:hakem": (veri: { oy: HakemOyu }) => void;
  /** Mırıldan: takım bildi (true) ya da pas (false). */
  "oyun:bildi": (veri: { bildi: boolean }) => void;
  /** Oda sahibi: bu fazı beklemeden bitir. */
  "oyun:gec": () => void;
  "oyun:lobiyeDon": () => void;
}

export interface SunucuOlaylari {
  durum: (g: OdaGorunumu) => void;
  bildirim: (b: { metin: string }) => void;
}

export * from "./tasima";

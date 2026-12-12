/**
 * İstemci–sunucu mesaj tipleri ve sabitleri.
 *
 * İki mod var:
 * - hikaye: "Yol Hikâyesi". Herkes saçma bir unvan ve başka birini hedef alan gizli bir görev alır.
 *   Her bölümde bir sahne çıkar; herkes gizlice birini seçip iyilik, kazık ya da ortaklık yapar.
 *   Hamleler aynı anda açılır, kısa hikâye satırlarına dönüşür, kazık atan kürsüde sesli savunma yapar.
 *   Akış: tanisma → (anons → hamle → acilis → kursu?)… → final.
 * - sarki: "Şarkı Savaşı". Takımlar sırayla, ekrandaki kelime geçen bir şarkıdan dize söyler, öbür
 *   takımlar hakemdir. Takımlı hikâyede bölüm arasına bir "Mırıldan" molası da girer.
 */

export type Mod = "hikaye" | "sarki";

export type OdaFazi =
  | "lobi"
  | "tanisma"
  | "anons"
  | "hamle"
  | "acilis"
  | "kursu"
  | "sira"
  | "hakem"
  | "mirildan"
  | "final";

export const EN_AZ_OYUNCU = 3;
export const EN_COK_OYUNCU = 40;
export const AD_UZUNLUGU = 16;
export const KELIME_UZUNLUGU = 22;
/** Bir oyuncunun lobide ekleyebileceği kendi kelimesi (lakap, iç şaka). */
export const KISI_BASI_KELIME = 5;
export const EN_COK_EL = 8;
export const EN_AZ_EL = 3;
export const VARSAYILAN_EL = 4;
export const EN_COK_GRUP = 4;
/** Kürsüde oylama, sanık konuşmaya başladıktan bu kadar sonra açılır. */
export const KURSU_DINLEME_MS = 8_000;

/** Takım adları. Renkleri istemci verir; sıra aynıdır. */
export const GRUPLAR = [
  { ad: "Kırmızı", cogul: "Kırmızılar" },
  { ad: "Mavi", cogul: "Maviler" },
  { ad: "Sarı", cogul: "Sarılar" },
  { ad: "Yeşil", cogul: "Yeşiller" },
] as const;

export interface Ayarlar {
  mod: Mod;
  /** Takım sayısı. Hikâyede 1 takımsız demek. */
  grupSayisi: number;
  /** Hikâyede bölüm, Şarkı Savaşı'nda el sayısı. */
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
  /** Hikâyede herkesin gördüğü unvan. */
  rol?: string;
  /** Bu fazda yapacağını yaptı mı. */
  tamam: boolean;
}

export type Hamle = "iyilik" | "kazik" | "ortak";

export type OlayTuru =
  | "ihanet"
  | "kurtarildi"
  | "karsilikliKazik"
  | "ittifak"
  | "kazik"
  | "dostluk"
  | "iyilik"
  | "yalnizOrtak";

export interface HikayeSatiri {
  metin: string;
  tur: OlayTuru | "ozel";
  /** Satırda adı geçenler. */
  kisiler: string[];
  /** Kim kaç puan aldı. */
  puanlar: Record<string, number>;
}

export interface TersKose {
  id: string;
  baslik: string;
  metin: string;
}

export interface SahneGorunumu {
  yer: string;
  resim: string;
  olay: string;
  secenekler: Record<Hamle, string>;
}

export interface KursuGorunumu {
  sanik: string;
  soru: string;
  inandik: number;
  inanmadik: number;
  toplam: number;
  oyum?: "inandik" | "inanmadik";
  /** Son bölümdeki kürsünün sonucu (anons ekranında). */
  sonuc?: { inandi: boolean; metin: string };
}

export interface HikayeGorunumu {
  sefer: string;
  /** 1'den başlar; tanışmada 0. */
  bolum: number;
  toplam: number;
  /** Kendi unvanın ve huyun. */
  karakter?: { rol: string; huy: string };
  /** Yalnız sahibine: gizli görev. */
  hedef?: string;
  sahne?: SahneGorunumu;
  tersKose?: TersKose;
  /** "Herkesin gözü üstünde" bölümünün yıldızı. */
  yildiz?: string;
  /** Kura bölümünde sana çıkan kişi. */
  kura?: string;
  benimHamlem?: { hedef: string; hamle: Hamle };
  /** Açılış: bölümün öne çıkan satırları. */
  satirlar?: HikayeSatiri[];
  /** Açılış: sana olanlar. */
  benimSatirlarim?: string[];
  /** İfşa bölümü: herkesin hamlesi. */
  tumHamleler?: { a: string; b: string; hamle: Hamle }[];
  kursu?: KursuGorunumu;
}

export type HakemOyu = "evet" | "hayir";

export interface SarkiGorunumu {
  tur: "kelime" | "mirildan";
  kelime?: string;
  sira?: number;
  ayakta: number[];
  dizeler: number[];
  dongu: number;
  hakemim?: boolean;
  hakemOyum?: HakemOyu;
  hakem?: { evet: number; hayir: number; toplam: number };
  sonOlay?: { metin: string; iyi: boolean; anahtar: number };
  mirildanan?: string;
  sarki?: { ad: string; sanatci: string };
  bilinen: number[];
  kazananlar?: number[];
}

export interface Odul {
  baslik: string;
  aciklama: string;
  emoji: string;
  oyuncuId: string;
}

export interface GorevSonucu {
  oyuncuId: string;
  metin: string;
  tamam: boolean;
}

export interface FinalGorunumu {
  mod: Mod;
  siralama: string[];
  takimSiralama: number[];
  oduller: Odul[];
  /** Hikâye: gizli görevler açılır. */
  gorevler?: GorevSonucu[];
  manset?: string;
  /** Hikâye: her bölümden bir satır. */
  ozet?: { bolum: number; yer: string; resim: string; metin: string }[];
}

export interface ElBilgisi {
  no: number;
  toplam: number;
  ikiKat: boolean;
  mod: Mod;
  tur: "hikaye" | "kelime" | "mirildan";
}

export interface OdaGorunumu {
  kod: string;
  faz: OdaFazi;
  ayarlar: Ayarlar;
  kalanMs?: number;
  sureMs?: number;
  oyuncular: OyuncuOzeti[];
  ben: { id: string; ad: string; host: boolean; grup: number };
  takimPuanlari: number[];
  el?: ElBilgisi;
  hikaye?: HikayeGorunumu;
  sarki?: SarkiGorunumu;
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
  /** Kartımı gördüm. */
  "oyun:hazir": () => void;
  /** Bölüm hamlesi; süre bitene kadar değiştirilebilir. */
  "oyun:hamle": (veri: { hedef: string; hamle: Hamle }, cb: (y: Yanit) => void) => void;
  "oyun:kursu": (veri: { oy: "inandik" | "inanmadik" }) => void;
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

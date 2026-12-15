/**
 * İstemci–sunucu mesaj tipleri ve sabitleri.
 *
 * İki mod var:
 * - hikaye: "Yol Hikâyesi". Netflix'in etkileşimli dizileri gibi dallanan, bütün otobüsün aynı anda oynadığı
 *   hikâye. Karakterler oyuncuların kendisi. Her sahnede bir karar: herkes oy verir (grup), kahraman gizlice
 *   seçer ve ötekiler tahmin eder (kahraman) ya da herkes birini seçer ve o yeni kahraman olur (kim).
 *   Kararlar bayrak açar; sonraki sahneler ve son bu bayraklara göre gelir. Akış: (secim → sonuc)… → final.
 * - sarki: "Şarkı Savaşı" (ek oyun). Takımlar sırayla, ekrandaki kelime geçen bir şarkıdan dize
 *   söyler, öbür takımlar hakemdir; araya mırıldanma elleri girer.
 */

export type Mod = "hikaye" | "sarki";

export type OdaFazi = "lobi" | "secim" | "sonuc" | "acilis" | "anons" | "sira" | "hakem" | "mirildan" | "final";

export const EN_AZ_OYUNCU = 3;
export const EN_COK_OYUNCU = 48;
export const AD_UZUNLUGU = 16;
export const EN_COK_GRUP = 4;
/** Şarkı Savaşı el sayısı. */
export const SARKI_EL = { enAz: 3, enCok: 8, varsayilan: 4 } as const;
/** Yol Hikâyesi sahne sayısı. */
export const SAHNE = { enAz: 5, enCok: 12, varsayilan: 8 } as const;

/** Şarkı Savaşı takım adları. Renkleri istemci verir; sıra aynıdır. */
export const GRUPLAR = [
  { ad: "Kırmızı", cogul: "Kırmızılar" },
  { ad: "Mavi", cogul: "Maviler" },
  { ad: "Sarı", cogul: "Sarılar" },
  { ad: "Yeşil", cogul: "Yeşiller" },
] as const;

export interface Ayarlar {
  mod: Mod;
  /** Şarkı Savaşı takım sayısı. Hikâyede herkes tek hikâyede: 1. */
  grupSayisi: number;
  /** Hikâyede sahne, Şarkı Savaşı'nda el sayısı. */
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
  /** Bu fazda yapacağını yaptı mı. */
  tamam: boolean;
}

export type SecimTuru = "grup" | "kahraman" | "kim";

export interface SahneGorunumu {
  /** 1'den başlar. */
  no: number;
  toplam: number;
  yer: string;
  resim: string;
  anlatim: string;
  /** Son sahne: puanlar iki kat. */
  ikiKat: boolean;
  tur: SecimTuru;
  soru: string;
  /** Sahnenin kahramanı (kahraman kararını o verir). */
  kahraman: string;
}

export interface SecimGorunumu {
  /** Benim bu karardaki işim. izle: geç katıldım. */
  rolum: "oy" | "kahraman" | "tahmin" | "izle";
  /** Grup ve kahraman kararı. */
  secenekler?: string[];
  /** Kim kararı. */
  adaylar?: string[];
  /** Seçenek sırası ya da kişi kimliği. */
  secimim?: string;
  /** Kaç kişi seçti / kaç kişi seçecek. */
  secen: number;
  toplam: number;
}

export interface SonucGorunumu {
  tur: SecimTuru;
  soru: string;
  /** Grup ve kahraman: seçenek yazıları ve kazanan. */
  secenekler?: string[];
  secilen: number;
  /** Kim: seçilen kişi. */
  kisi?: string;
  /** Oy ya da tahmin dağılımı; anahtar seçenek sırası ya da kişi kimliği. */
  dagilim: { anahtar: string; sayi: number }[];
  /** Hikâyeye giren satır. */
  satir: string;
  /** Kahraman kararında bilenler; grupta çoğunluk; kimde kazanana oy verenler. */
  dogrular: string[];
  /** Benim seçimim (seçenek sırası ya da kişi). */
  secimim?: string;
  puanlar: Record<string, number>;
  /** Sonraki sahnenin kahramanı. */
  kahraman: string;
}

export interface HikayeGorunumu {
  sahne?: SahneGorunumu;
  secim?: SecimGorunumu;
  sonuc?: SonucGorunumu;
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
  oyuncuId: string;
}

export interface HikayeSayfasi {
  no: number;
  yer: string;
  resim: string;
  satirlar: string[];
  /** Verilen karar, kısaca: "Otobüs: Yola çıkalım", "Ayşe: Şoföre söyler", "Seçilen: Burak". */
  karar?: string;
}

export interface FinalGorunumu {
  mod: Mod;
  siralama: string[];
  /** Şarkı Savaşı: takımlar, iyiden kötüye. */
  takimSiralama: number[];
  oduller: Odul[];
  /** Hikâye: sahne sahne yolculuk ve son. */
  hikaye?: { baslik: string; sayfalar: HikayeSayfasi[]; son: { baslik: string; satirlar: string[] } };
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
  /** Lobide, hikâye modunda: bu odada oynanabilecek farklı hikâye sayısı (okunur yazı). */
  olasilik?: string;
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
  "oda:botEkle": () => void;
  "oda:botCikar": () => void;
  "oda:ayril": () => void;
  "oyun:baslat": (cb: (y: Yanit) => void) => void;
  /** Karar: seçenek sırası (grup, kahraman, tahmin) ya da kişi kimliği (kim). Süre bitene kadar değişebilir. */
  "oyun:sec": (veri: { secim: string }, cb: (y: Yanit) => void) => void;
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

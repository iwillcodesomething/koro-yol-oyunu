/**
 * İstemci–sunucu mesaj tipleri ve sabitleri.
 *
 * Oyun akışı: lobi → kadro (herkes unvanını görür) → her durakta bir tur → final (destan, ödüller).
 * Bir tur: yaz (cevap yazılır) → oyla → sonuc. "Kim yapar?" turunda yazma yok, doğrudan oylanır.
 */

export type OdaFazi = "lobi" | "kadro" | "yaz" | "oyla" | "sonuc" | "final";

/**
 * - doldur: cümledeki boşluğu herkes doldurur, en komiği oylanır.
 * - kimYapar: "Kim yapar?" sorusunda herkes bir arkadaşını seçer.
 * - kimYazdi: herkes bir soruyu cevaplar; bir cevap gösterilir, kimin yazdığı tahmin edilir.
 */
export type TurTuru = "doldur" | "kimYapar" | "kimYazdi";

export const EN_AZ_OYUNCU = 3;
export const EN_COK_OYUNCU = 40;
export const AD_UZUNLUGU = 16;
export const CEVAP_UZUNLUGU = 48;
export const EN_AZ_TUR = 4;
export const EN_COK_TUR = 12;
export const VARSAYILAN_TUR = 7;
/** Doldur turunda bir oyuncuya gösterilen en fazla cevap (40 kişilik odada liste kısa kalsın). */
export const EN_COK_SECENEK = 8;

export interface OyuncuOzeti {
  id: string;
  ad: string;
  bagli: boolean;
  bot: boolean;
  host: boolean;
  puan: number;
  /** Renk sırası (istemci paletinden). */
  renk: number;
  emoji: string;
  /** Oyun başlayınca verilen unvan. */
  unvan?: string;
  /** Bu fazda yapacağını yaptı mı (cevap yazdı / oy verdi). */
  tamam: boolean;
}

export interface SecenekOzeti {
  /** Doldur: cevap kimliği. Kim yapar / kim yazdı: oyuncu kimliği. */
  id: string;
  metin: string;
}

export type TurSonucu =
  | {
      tur: "doldur";
      /** Oy sayısına göre çoktan aza. */
      cevaplar: { metin: string; yazanId: string; oy: number }[];
      kazananIdler: string[];
    }
  | {
      tur: "kimYapar";
      oylar: { oyuncuId: string; oy: number }[];
      kazananIdler: string[];
      rozet: string;
      /** Kazananı seçenler (kalabalığı okuyanlar). */
      bilenler: string[];
    }
  | {
      tur: "kimYazdi";
      metin: string;
      yazanId: string;
      dogruBilenler: string[];
      /** Yanlış tahmin edenlerin sayısı (yazar bunlardan puan alır). */
      kandirilan: number;
      /** Gösterilmeyen diğer cevaplar, yazarsız. */
      digerleri: string[];
    };

export interface TurGorunumu {
  no: number;
  toplam: number;
  tur: TurTuru;
  /** Durak tabelası, ör. "Bolu Dağı, 03.12". */
  durak: string;
  soru: string;
  /** Son tur: puanlar iki kat. */
  ikiKat: boolean;
  /** Oylama seçenekleri (bu oyuncuya özel; kendi cevabı yer almaz). */
  secenekler?: SecenekOzeti[];
  /** Kim yazdı: tahmin edilen cevap. */
  gosterilen?: string;
  benimCevabim?: string;
  benimOyum?: string;
  /** Kim yazdı: gösterilen cevap benimse oy vermem. */
  oyVeremem?: boolean;
  sonuc?: TurSonucu;
  /** Bu turda kim kaç puan aldı. */
  puanlar?: Record<string, number>;
  /** Bu turun destana eklediği satır. */
  destanSatiri?: string;
}

export interface Odul {
  baslik: string;
  aciklama: string;
  emoji: string;
  oyuncuId: string;
}

export interface FinalGorunumu {
  destan: string[];
  oduller: Odul[];
  /** Puana göre sıralı oyuncu kimlikleri. */
  siralama: string[];
}

export interface OdaGorunumu {
  kod: string;
  faz: OdaFazi;
  ayarlar: { turSayisi: number };
  /** Bu fazın kalan süresi (sunucu saatinden bağımsız). */
  kalanMs?: number;
  sureMs?: number;
  oyuncular: OyuncuOzeti[];
  ben: { id: string; ad: string; host: boolean };
  tur?: TurGorunumu;
  final?: FinalGorunumu;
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
  "oyun:cevap": (veri: { metin: string }, cb: (y: Yanit) => void) => void;
  "oyun:oy": (veri: { secim: string }, cb: (y: Yanit) => void) => void;
  /** Oda sahibi: bu fazı beklemeden bitir. */
  "oyun:gec": () => void;
  "oyun:lobiyeDon": () => void;
}

export interface SunucuOlaylari {
  durum: (g: OdaGorunumu) => void;
  bildirim: (b: { metin: string }) => void;
}

export * from "./tasima";

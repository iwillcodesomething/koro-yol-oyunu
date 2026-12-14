/**
 * İstemci–sunucu mesaj tipleri ve sabitleri.
 *
 * İki mod var:
 * - hikaye: "Yol Hikâyesi". Hikâyenin karakterleri oyuncuların kendisi. Otobüs durak durak ilerler;
 *   her durakta bir soru gelir ("Molada otobüsü kim kaçırır?"). Kaptan gizlice cevaplar, ötekiler
 *   kaptanın kimi seçtiğini tahmin eder (ya da herkes oy verir). Seçilen kişi hikâyede o durağın
 *   yıldızı olur, ne yapacağını seçer ve sonraki durağın kaptanı olur. Oyun sonunda yolculuk,
 *   oyuncuların adlarıyla, resimli bir hikâye olarak okunur.
 *   Akış: tanisma → (soru → acilis)… → final.
 * - sarki: "Şarkı Savaşı" (ek oyun). Takımlar sırayla, ekrandaki kelime geçen bir şarkıdan dize
 *   söyler, öbür takımlar hakemdir; araya mırıldanma elleri girer.
 */

export type Mod = "hikaye" | "sarki";

export type OdaFazi = "lobi" | "tanisma" | "soru" | "acilis" | "anons" | "sira" | "hakem" | "mirildan" | "final";

export const EN_AZ_OYUNCU = 3;
export const EN_COK_OYUNCU = 40;
export const AD_UZUNLUGU = 16;
/** Tanışma cevabı (bir eşya). */
export const CEVAP_UZUNLUGU = 30;
/** Bir otobüste (hikâye grubunda) en fazla bu kadar kişi; fazlası otomatik bölünür. */
export const OTOBUS_KAPASITESI = 12;
export const EN_COK_GRUP = 4;
/** Şarkı Savaşı el sayısı. */
export const SARKI_EL = { enAz: 3, enCok: 8, varsayilan: 4 } as const;
/** Yol Hikâyesi durak sayısı. */
export const DURAK = { enAz: 4, enCok: 12, varsayilan: 8 } as const;

/** Takım (Şarkı Savaşı) ve otobüs (Yol Hikâyesi) adları. Renkleri istemci verir; sıra aynıdır. */
export const GRUPLAR = [
  { ad: "Kırmızı", cogul: "Kırmızılar" },
  { ad: "Mavi", cogul: "Maviler" },
  { ad: "Sarı", cogul: "Sarılar" },
  { ad: "Yeşil", cogul: "Yeşiller" },
] as const;

export interface Ayarlar {
  mod: Mod;
  /** Takım ya da otobüs sayısı. Hikâyede 1 tek otobüs demek. */
  grupSayisi: number;
  /** Hikâyede durak, Şarkı Savaşı'nda el sayısı. */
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

export type SoruTuru = "kim" | "sirala" | "herkes";

export interface DurakGorunumu {
  /** 1'den başlar. */
  no: number;
  toplam: number;
  yer: string;
  resim: string;
  giris: string;
  /** Son durak: puanlar iki kat. */
  ikiKat: boolean;
}

export interface SoruGorunumu {
  tur: SoruTuru;
  metin: string;
  /** Kim ve sırala sorularında soruyu cevaplayan. */
  kaptan?: string;
  /** Benim bu sorudaki işim. izle: geç katıldım ya da tek kaldım. */
  rolum: "kaptan" | "tahmin" | "oy" | "izle";
  /** Gönderdiğim seçim (kaptanın sıralamasında üç kişi). */
  secimim?: string[];
  /** Seçebileceğim kişiler. */
  adaylar: string[];
}

export interface AcilisGorunumu {
  tur: SoruTuru;
  soru: string;
  kaptan?: string;
  /** Kaptanın cevabı ya da en çok oy alan: durağın yıldızı. */
  yildiz: string;
  /** Sırala: kaptanın ikinci ve üçüncüsü. */
  ikinci?: string;
  ucuncu?: string;
  /** Herkes sorusu: oy alanlar, çoktan aza. */
  oylar?: { id: string; sayi: number }[];
  /** Hikâye satırı. */
  satir: string;
  /** Kim kimi tahmin etti (ya da kime oy verdi). */
  tahminler: Record<string, string>;
  /** Tam bilenler. */
  dogrular: string[];
  /** Sırala: ilk üçten birini bilenler. */
  yakinlar: string[];
  puanlar: Record<string, number>;
  /** Yalnız yıldıza: seçebileceği iki hamle. */
  secenekler?: { no: number; metin: string; kisi: boolean }[];
  /** Yıldız seçtikten sonra herkese. */
  hamle?: { metin: string; satir: string; kisi?: string };
  /** Sonraki durağın kaptanı (hamleden sonra). */
  sonrakiKaptan?: string;
}

export interface HikayeGorunumu {
  /** Benim otobüsüm. */
  grup: number;
  grupSayisi: number;
  /** Tanışma: soru ve benim cevabım. */
  tanisma?: { soru: string; cevabim?: string };
  durak?: DurakGorunumu;
  soru?: SoruGorunumu;
  acilis?: AcilisGorunumu;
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
}

export interface FinalGorunumu {
  mod: Mod;
  siralama: string[];
  /** Birden çok takım ya da otobüs varsa, iyiden kötüye. Hikâyede otobüs puanı kişi başı ortalamadır. */
  takimSiralama: number[];
  oduller: Odul[];
  /** Hikâye: benim otobüsümün yolculuğu, durak durak. */
  hikaye?: { baslik: string; sayfalar: HikayeSayfasi[] };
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
  /** Tanışma cevabı; boş gelirse oyun bir eşya uydurur. */
  "oyun:cevap": (veri: { metin: string }, cb: (y: Yanit) => void) => void;
  /** Soruda seçim: kaptanın cevabı (sırala'da üç kişi, sırayla), tahmin ya da oy. Süre bitene kadar değişebilir. */
  "oyun:sec": (veri: { kisiler: string[] }, cb: (y: Yanit) => void) => void;
  /** Yıldızın hamlesi: seçeneğin numarası, gerekiyorsa yanına aldığı kişi. */
  "oyun:hamle": (veri: { no: number; kisi?: string }, cb: (y: Yanit) => void) => void;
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

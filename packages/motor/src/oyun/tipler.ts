import type { Duygu, Zaman } from "../icerik/sema";

export type Faz = "secim" | "hikaye" | "bitti";
export type Sonuc = "basari" | "ters";

export interface OyuncuGirdisi {
  id: string;
  ad: string;
}

export interface OyunAyarlari {
  tohum: string;
  turSayisi: number;
  /** Boşsa tohumdan seçilir. */
  senaryoId?: string;
}

export interface Karakter {
  arketipId: string;
  tuhaflikId: string;
  hedefId: string;
}

export interface OyuncuDurumu {
  id: string;
  ad: string;
  karakter: Karakter;
  puan: number;
}

export interface Hamle {
  kartId: string;
  hedefId: string;
  /** Süre dolduğu ya da bot oynadığı için motor seçtiyse true. */
  otomatik: boolean;
}

export interface HamleSonucu {
  yapanId: string;
  hedefId: string;
  eylemId: string;
  sonuc: Sonuc;
  otomatik: boolean;
  /** Bu tur yapana ve hedefe yazılan puan farkı (sınırlamadan sonra). */
  puanYapan: number;
  puanHedef: number;
  /** Hikâye metnine girdiyse cümlesi ve şablon kimliği. */
  cumle?: string;
  sablonKimligi?: string;
}

export interface SahneDurumu {
  sahneId: string;
  ad: string;
  metin: string;
  duygu: Duygu;
  zaman: Zaman;
  emojiler: string[];
  senaryoId: string;
}

export interface TurKaydi {
  tur: number;
  sahne: SahneDurumu;
  hamleler: HamleSonucu[];
  olayKimligi?: string;
  bolum: string;
}

export interface HikayeParcasi {
  tur: number;
  tip: "giris" | "sahne" | "bolum" | "final";
  metin: string;
}

export interface SiralamaSatiri {
  id: string;
  puan: number;
  hedefTamam: boolean;
  hedefBonusu: number;
}

export interface OyunSonucu {
  finalKimligi: string;
  final: string;
  siralama: SiralamaSatiri[];
}

/** Oyunu tekrar oynanmaz kılmak için tutulan imzalar (V3'te tekrar testinde kullanılacak). */
export interface OyunImzasi {
  senaryo: string;
  sahneler: string[];
  olaylar: string[];
  sablonlar: string[];
}

export interface OyunDurumu {
  tohum: string;
  senaryoId: string;
  turSayisi: number;
  tur: number;
  faz: Faz;
  oyuncular: OyuncuDurumu[];
  eller: Record<string, string[]>;
  hamleler: Record<string, Hamle>;
  sahne: SahneDurumu;
  gecmis: TurKaydi[];
  hikaye: HikayeParcasi[];
  imza: OyunImzasi;
  sonuc?: OyunSonucu;
}

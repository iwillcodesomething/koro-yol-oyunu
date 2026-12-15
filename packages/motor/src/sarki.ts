/**
 * Şarkı Savaşı kuralları. Saf fonksiyonlar; akış packages/oda içinde.
 */
export const SARKI_PUAN = {
  /** Takım: geçerli sayılan her dize. */
  dize: 20,
  /** Takım: kelimede ayakta kalan son takım. */
  kelime: 100,
  /** Takım: mırıldanınca bilinen her şarkı. */
  bildi: 50,
  /** Kişi: "Söyledik"e basan ve dizesi geçen. */
  solist: 20,
  /** Kişi: mırıldanan, bilinen her şarkı için. */
  mirildanan: 50,
} as const;

/** Bir kelimede en fazla kaç tam tur dönülür; sonra ayakta kalanlar paylaşır. */
export const EN_COK_DONGU = 3;

export type SarkiTuru = "kelime" | "mirildan";

/** El türleri: iki kelime, bir mırıldan… Son el her zaman kelime (iki kat). */
export function sarkiElTurleri(elSayisi: number): SarkiTuru[] {
  const turler = Array.from({ length: elSayisi }, (_, i) => (i % 2 === 1 ? "mirildan" : "kelime") as SarkiTuru);
  if (elSayisi > 0) turler[elSayisi - 1] = "kelime";
  return turler;
}

/** Hakem kararı: "olmadı" diyenler "oldu" diyenlerden fazlaysa dize geçmez. Kimse oy vermezse geçer. */
export function hakemKarari(evet: number, hayir: number): boolean {
  return hayir <= evet;
}

/** `su` takımından sonra sırası gelen ayaktaki takım. */
export function sonrakiSira(ayakta: readonly number[], su: number, grupSayisi: number): number | undefined {
  for (let i = 1; i <= grupSayisi; i++) {
    const aday = (su + i) % grupSayisi;
    if (ayakta.includes(aday)) return aday;
  }
  return undefined;
}

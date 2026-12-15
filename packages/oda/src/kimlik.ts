/** Node'da ve tarayıcıda (Android WebView dahil) aynı çalışan rastgele kimlik üretimi. */

function rastgeleBaytlar(n: number): Uint8Array {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return b;
}

export function rastgeleKimlik(bayt = 16): string {
  return Array.from(rastgeleBaytlar(bayt), (x) => x.toString(16).padStart(2, "0")).join("");
}

/** Karışabilecek harfler (I, O, Q, W, X) yok. */
export const KOD_ALFABESI = "ABCDEFGHJKLMNPRSTUVYZ";

export function odaKoduUret(mevcut: (kod: string) => boolean): string {
  for (let deneme = 0; deneme < 1000; deneme++) {
    const kod = Array.from(rastgeleBaytlar(4), (x) => KOD_ALFABESI[x % KOD_ALFABESI.length]).join("");
    if (!mevcut(kod)) return kod;
  }
  throw new Error("Boş oda kodu bulunamadı");
}

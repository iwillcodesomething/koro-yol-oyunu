/**
 * Belirleyici (deterministic) rastgele sayı üreteci.
 * Motordaki tüm rastgelelik buradan gelir; Math.random kullanılmaz.
 */

/** Metni 32 bitlik tohumlara çeviren karma (xmur3). */
function xmur3(metin: string): () => number {
  let h = 1779033703 ^ metin.length;
  for (let i = 0; i < metin.length; i++) {
    h = Math.imul(h ^ metin.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

/** sfc32 üreteci: 0 ile 1 arası sayı döndürür. */
function sfc32(a: number, b: number, c: number, d: number): () => number {
  return () => {
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

export class Rng {
  private readonly uret: () => number;

  private constructor(readonly tohum: string) {
    const karma = xmur3(tohum);
    this.uret = sfc32(karma(), karma(), karma(), karma());
    // İlk birkaç değeri at: kısa tohumlarda dağılımı iyileştirir.
    for (let i = 0; i < 12; i++) this.uret();
  }

  static tohumdan(tohum: string): Rng {
    return new Rng(tohum);
  }

  /** Bu akıştan bağımsız, etiketle türetilmiş yeni bir akış. */
  catal(etiket: string): Rng {
    return new Rng(`${this.tohum}/${etiket}`);
  }

  /** [0, 1) */
  sayi(): number {
    return this.uret();
  }

  /** [0, n) arası tam sayı. */
  tamsayi(n: number): number {
    if (n <= 0) throw new Error("tamsayi: n pozitif olmalı");
    return Math.floor(this.uret() * n);
  }

  /** olasilik ihtimalle true. */
  zar(olasilik: number): boolean {
    return this.uret() < olasilik;
  }

  sec<T>(dizi: readonly T[]): T {
    if (dizi.length === 0) throw new Error("sec: boş dizi");
    return dizi[this.tamsayi(dizi.length)] as T;
  }

  /** Ağırlıklı seçim. Ağırlıklar pozitif olmalı. */
  agirlikliSec<T>(dizi: readonly T[], agirlik: (x: T) => number): T {
    if (dizi.length === 0) throw new Error("agirlikliSec: boş dizi");
    const toplam = dizi.reduce((t, x) => t + agirlik(x), 0);
    let r = this.uret() * toplam;
    for (const x of dizi) {
      r -= agirlik(x);
      if (r < 0) return x;
    }
    return dizi[dizi.length - 1] as T;
  }

  /** Yeni, karıştırılmış bir dizi döndürür (Fisher–Yates). */
  karistir<T>(dizi: readonly T[]): T[] {
    const kopya = [...dizi];
    for (let i = kopya.length - 1; i > 0; i--) {
      const j = this.tamsayi(i + 1);
      [kopya[i], kopya[j]] = [kopya[j] as T, kopya[i] as T];
    }
    return kopya;
  }

  /** Diziden tekrarsız n eleman. */
  ornekle<T>(dizi: readonly T[], n: number): T[] {
    return this.karistir(dizi).slice(0, n);
  }
}

/**
 * Türkçe ek motoru: ünlü uyumu ve sert ünsüz benzeşmesine göre hâl ekleri.
 * Özel adlarda (oyuncu adları) kesme işareti konur ve ünsüz yumuşaması yapılmaz: "Burak'a", "Ayşe'ye".
 */

export const EKLER = ["e", "i", "in", "de", "den", "le", "buyuk"] as const;
export type Ek = (typeof EKLER)[number];

const KALIN = new Set(["a", "ı", "o", "u"]);
const INCE = new Set(["e", "i", "ö", "ü"]);
const UNLULER = new Set([...KALIN, ...INCE]);
const SERT = new Set(["f", "s", "t", "k", "ç", "ş", "h", "p"]);

export function kucukHarf(metin: string): string {
  return metin.toLocaleLowerCase("tr-TR");
}

export function buyukBaslat(metin: string): string {
  const i = metin.search(/\S/);
  if (i < 0) return metin;
  return metin.slice(0, i) + metin.charAt(i).toLocaleUpperCase("tr-TR") + metin.slice(i + 1);
}

/** Kelimenin son ünlüsü. Ünlü yoksa (örn. "Hz") ince "e" varsayılır. */
function sonUnlu(kelime: string): string {
  const k = kucukHarf(kelime);
  for (let i = k.length - 1; i >= 0; i--) {
    const h = k.charAt(i);
    if (UNLULER.has(h)) return h;
  }
  return "e";
}

function sonHarf(kelime: string): string {
  const k = kucukHarf(kelime).replace(/[^a-zçğıöşü]/g, "");
  return k.charAt(k.length - 1) || "e";
}

/** İki yönlü uyum: a / e */
function ikili(kelime: string): "a" | "e" {
  return KALIN.has(sonUnlu(kelime)) ? "a" : "e";
}

/** Dört yönlü uyum: ı / i / u / ü */
function dortlu(kelime: string): "ı" | "i" | "u" | "ü" {
  const u = sonUnlu(kelime);
  if (u === "a" || u === "ı") return "ı";
  if (u === "e" || u === "i") return "i";
  if (u === "o" || u === "u") return "u";
  return "ü";
}

/**
 * Kelimeye ek getirir. Çok kelimeli ifadelerde ek son kelimeye eklenir.
 * ozelAd true ise araya kesme işareti girer.
 */
const RAKAM_OKUNUSU = ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];

export function ekle(kelime: string, ek: Ek, ozelAd = false): string {
  if (ek === "buyuk") return buyukBaslat(kelime);
  // "Selin 2" gibi rakamla biten adlarda ek, rakamın okunuşuna göre: "Selin 2'ye"
  const sonRakam = /(\d)\s*$/.exec(kelime)?.[1];
  const okunus = sonRakam !== undefined ? RAKAM_OKUNUSU[Number(sonRakam)]! : kelime;
  const son = sonHarf(okunus);
  const unluyleBiter = UNLULER.has(son);
  const sert = SERT.has(son);
  const a = ikili(okunus);
  const i = dortlu(okunus);
  let soneki: string;
  switch (ek) {
    case "e":
      soneki = (unluyleBiter ? "y" : "") + a;
      break;
    case "i":
      soneki = (unluyleBiter ? "y" : "") + i;
      break;
    case "in":
      soneki = (unluyleBiter ? "n" : "") + i + "n";
      break;
    case "de":
      soneki = (sert ? "t" : "d") + a;
      break;
    case "den":
      soneki = (sert ? "t" : "d") + a + "n";
      break;
    case "le":
      soneki = (unluyleBiter ? "y" : "") + "l" + a;
      break;
  }
  return kelime + (ozelAd ? "'" : "") + soneki;
}

export function ekMi(x: string): x is Ek {
  return (EKLER as readonly string[]).includes(x);
}

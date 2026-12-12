/**
 * Oyuncu adları için basit küfür filtresi.
 * Ad, Türkçe harfler ve rakam-harf benzerlikleri sadeleştirilerek parçalara ayrılır;
 * her parça kök listesiyle karşılaştırılır. Kısa köklerde tam eşleşme, uzunlarda başlangıç eşleşmesi aranır.
 */

const KISA_KOKLER = ["amk", "aq", "mk", "oc", "sik", "got", "piç", "pic", "sg", "skm"];
const UZUN_KOKLER = [
  "orospu", "siktir", "sikerim", "sikim", "yarak", "yarrak", "amcik", "aminako", "ibne", "pezevenk",
  "kahpe", "gavat", "kaltak", "serefsiz", "puşt", "pust", "dalyarak", "gotveren", "taşak", "tasak", "fuck", "shit", "bitch", "salak", "aptal", "gerizekali", "geri zekali",
];

function sadelestir(metin: string): string {
  return metin
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a")
    .replace(/\$/g, "s");
}

const kisa = new Set(KISA_KOKLER.map(sadelestir));
const uzun = UZUN_KOKLER.map(sadelestir);

export function kufurluMu(ad: string): boolean {
  const sade = sadelestir(ad);
  const parcalar = sade.split(/[^a-z]+/).filter(Boolean);
  const bitisik = parcalar.join("");
  for (const p of parcalar) {
    if (kisa.has(p)) return true;
    if (uzun.some((k) => p.startsWith(k))) return true;
  }
  return uzun.some((k) => bitisik.includes(k));
}

/**
 * Sunucu adresi. Web sürümü kendisini sunan sunucuya bağlanır.
 * Android uygulaması (APK) ise uzaktaki sunucuya bağlanır: adres derlemede verilir,
 * ayarlardan değiştirilebilir ve telefonda saklanır.
 */
const ANAHTAR = "yol-sunucu";

export const UYGULAMA_ICINDE = import.meta.env.VITE_UYGULAMA === "android";
const VARSAYILAN = (import.meta.env.VITE_SUNUCU_ADRESI ?? "").trim();

export function adresiDuzelt(ham: string): string {
  let adres = ham.trim().replace(/\/+$/, "");
  if (!adres) return "";
  if (!/^https?:\/\//i.test(adres)) adres = `https://${adres}`;
  return adres;
}

/** Bağlanılacak adres; undefined ise sayfayı sunan sunucu kullanılır. */
export function sunucuAdresi(): string | undefined {
  const kayitli = localStorage.getItem(ANAHTAR);
  if (kayitli) return kayitli;
  return UYGULAMA_ICINDE && VARSAYILAN ? adresiDuzelt(VARSAYILAN) : undefined;
}

export function sunucuAdresiniKaydet(ham: string): void {
  const adres = adresiDuzelt(ham);
  if (adres && adres !== adresiDuzelt(VARSAYILAN)) localStorage.setItem(ANAHTAR, adres);
  else localStorage.removeItem(ANAHTAR);
}

/** Arkadaşların tarayıcıdan açacağı adres (uygulamasız katılım için). */
export function webAdresi(): string {
  return sunucuAdresi() ?? location.origin;
}

/**
 * Nereye bağlanılacağı.
 * - Oda sahibinin telefonunun sunduğu sayfa (tarayıcıdan katılan arkadaşlar): o telefondaki yerel sunucu.
 * - Android uygulaması: varsayılan olarak internete bağlanmaz; oda bu telefonda açılır ya da
 *   başka telefonun odasına katılınır. İsteyen ayarlardan internet sunucusu adresi girebilir.
 * - Web sürümü: kendisini sunan sunucu.
 */
const ANAHTAR = "yol-sunucu";

declare global {
  interface Window {
    /** Sayfa oda sahibinin telefonundaki yerel sunucudan geldiyse 1 (sunucu ekler). */
    YOL_YEREL?: number;
  }
}

/** Sayfa, oda sahibinin telefonundaki yerel sunucudan mı geldi? */
export const YEREL_SAYFA = typeof window !== "undefined" && window.YOL_YEREL === 1;

/** Android uygulamasının kendi içinde mi çalışıyoruz? (Telefondan sunulan sayfa aynı dosyaları kullanır ama uygulama değildir.) */
export const UYGULAMA_ICINDE = import.meta.env.VITE_UYGULAMA === "android" && !YEREL_SAYFA;
const VARSAYILAN = (import.meta.env.VITE_SUNUCU_ADRESI ?? "").trim();

export function adresiDuzelt(ham: string): string {
  let adres = ham.trim().replace(/\/+$/, "");
  if (!adres) return "";
  if (!/^https?:\/\//i.test(adres)) adres = `https://${adres}`;
  return adres;
}

/** İnternet sunucusu adresi; undefined ise (web sürümünde) sayfayı sunan sunucu kullanılır. */
export function sunucuAdresi(): string | undefined {
  if (YEREL_SAYFA) return undefined;
  const kayitli = localStorage.getItem(ANAHTAR);
  if (kayitli) return kayitli;
  return UYGULAMA_ICINDE && VARSAYILAN ? adresiDuzelt(VARSAYILAN) : undefined;
}

export function sunucuAdresiniKaydet(ham: string): void {
  const adres = adresiDuzelt(ham);
  if (adres && adres !== adresiDuzelt(VARSAYILAN)) localStorage.setItem(ANAHTAR, adres);
  else localStorage.removeItem(ANAHTAR);
}

/** Uygulamada internet sunucusu ayarlı mı? */
export function cevrimiciSunucuVar(): boolean {
  return UYGULAMA_ICINDE && !!sunucuAdresi();
}

/** Arkadaşların tarayıcıdan açacağı adres (uygulamasız katılım için). */
export function webAdresi(): string {
  return sunucuAdresi() ?? location.origin;
}

/** "192.168.43.1:8080" gibi bir girdiyi yerel sunucunun WebSocket adresine çevirir. */
export function yerelWsAdresi(ham: string): string | undefined {
  const t = ham.trim().replace(/^[a-z]+:\/\//i, "").replace(/[/?#].*$/, "");
  if (!/^[\w.-]+(:\d{1,5})?$/.test(t)) return undefined;
  return `ws://${t.includes(":") ? t : `${t}:8080`}/ws`;
}

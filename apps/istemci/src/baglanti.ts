import {
  HafifSoket,
  YEREL_WS_YOLU,
  type IstemciOlaylari,
  type OdaGorunumu,
  type SunucuOlaylari,
  type Tasima,
  type Yanit,
} from "@yol/protokol";
import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { sunucuAdresi, UYGULAMA_ICINDE, YEREL_SAYFA } from "./sunucu-adresi";

type Dinleyici = (...argumanlar: never[]) => void;
type BaglantiOlayi = "connect" | "disconnect";

/**
 * Ekranların kullandığı tek soket. Altındaki taşıma değiştirilebilir:
 * internet sunucusu (Socket.IO), oda sahibinin telefonu (HafifSoket) ya da
 * bu telefonda açılan oda (bellek). Dinleyiciler taşıma değişince taşınır.
 */
class DegisenSoket {
  private tasima?: Tasima;
  private readonly dinleyiciler = new Map<string, Set<Dinleyici>>();
  private readonly ileticiler = new Map<string, Dinleyici>();

  get connected(): boolean {
    return this.tasima?.connected ?? false;
  }

  /** Bir bağlantı yolu seçilmiş mi? (Uygulamada oda açılana ya da katılınana kadar yok.) */
  get tasimaVar(): boolean {
    return !!this.tasima;
  }

  kullan(yeni: Tasima | undefined): void {
    const eski = this.tasima;
    if (eski === yeni) return;
    const bagliydi = eski?.connected ?? false;
    if (eski) {
      for (const [ad, f] of this.ileticiler) eski.off(ad, f);
      eski.disconnect();
    }
    this.tasima = yeni;
    if (yeni) for (const [ad, f] of this.ileticiler) yeni.on(ad, f);
    if (bagliydi) this.yay("disconnect");
    if (yeni?.connected) this.yay("connect");
  }

  private yay(ad: string, veri?: unknown) {
    for (const f of [...(this.dinleyiciler.get(ad) ?? [])]) (f as (v?: unknown) => void)(veri);
  }

  on<K extends keyof SunucuOlaylari>(ad: K, f: SunucuOlaylari[K]): void;
  on(ad: BaglantiOlayi, f: () => void): void;
  on(ad: string, f: Dinleyici): void {
    let k = this.dinleyiciler.get(ad);
    if (!k) this.dinleyiciler.set(ad, (k = new Set()));
    k.add(f);
    if (!this.ileticiler.has(ad)) {
      const ilet = ((v?: unknown) => this.yay(ad, v)) as Dinleyici;
      this.ileticiler.set(ad, ilet);
      this.tasima?.on(ad, ilet);
    }
  }

  off<K extends keyof SunucuOlaylari>(ad: K, f: SunucuOlaylari[K]): void;
  off(ad: BaglantiOlayi, f: () => void): void;
  off(ad: string, f: Dinleyici): void {
    this.dinleyiciler.get(ad)?.delete(f);
  }

  emit<K extends keyof IstemciOlaylari>(ad: K, ...argumanlar: Parameters<IstemciOlaylari[K]>): void {
    if (this.tasima) {
      this.tasima.emit(ad, ...argumanlar);
      return;
    }
    const son = argumanlar[argumanlar.length - 1];
    if (typeof son === "function") (son as (y: Yanit) => void)({ tamam: false, hata: "Bağlantı yok" });
  }
}

export const soket = new DegisenSoket();

function ilkTasima(): Tasima | undefined {
  if (YEREL_SAYFA) return new HafifSoket(`ws://${location.host}${YEREL_WS_YOLU}`);
  const adres = sunucuAdresi();
  // Uygulamada internet sunucusu ayarlı değilse: oda bu telefonda açılınca ya da katılınca bağlanılır.
  if (UYGULAMA_ICINDE && !adres) return undefined;
  const secenekler = { transports: ["websocket", "polling"] };
  return (adres ? io(adres, secenekler) : io(secenekler)) as unknown as Tasima;
}

soket.kullan(ilkTasima());

/** Başka telefondaki odaya (yerel sunucuya) bağlanır. */
export function yereleBaglan(wsAdresi: string, beklemeMs = 6000): Promise<boolean> {
  soket.kullan(new HafifSoket(wsAdresi));
  return baglanmayiBekle(beklemeMs);
}

export function baglanmayiBekle(ms: number): Promise<boolean> {
  if (soket.connected) return Promise.resolve(true);
  return new Promise((coz) => {
    const bitti = (sonuc: boolean) => {
      clearTimeout(t);
      soket.off("connect", baglandi);
      coz(sonuc);
    };
    const baglandi = () => bitti(true);
    const t = setTimeout(() => bitti(false), ms);
    soket.on("connect", baglandi);
  });
}

const KIMLIK_ANAHTARI = "yol-oyuncu-id";
const ODA_ANAHTARI = "yol-oda";

function rastgeleKimlik(): string {
  // crypto.randomUUID yalnızca https'te var; yerel ağda (http) da çalışsın diye getRandomValues.
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export function oyuncuKimligi(): string {
  let id = localStorage.getItem(KIMLIK_ANAHTARI);
  if (!id) {
    id = rastgeleKimlik();
    localStorage.setItem(KIMLIK_ANAHTARI, id);
  }
  return id;
}

interface KayitliOda {
  kod: string;
  ad: string;
}

export function kayitliOda(): KayitliOda | undefined {
  try {
    const v = JSON.parse(localStorage.getItem(ODA_ANAHTARI) ?? "null") as KayitliOda | null;
    return v?.kod && v.ad ? v : undefined;
  } catch {
    return undefined;
  }
}

export function sonAd(): string {
  return localStorage.getItem("yol-ad") ?? "";
}

function odayiKaydet(kod: string, ad: string) {
  localStorage.setItem(ODA_ANAHTARI, JSON.stringify({ kod, ad }));
  localStorage.setItem("yol-ad", ad);
}

export function odayiUnut() {
  localStorage.removeItem(ODA_ANAHTARI);
}

export function odaOlustur(ad: string): Promise<Yanit> {
  return new Promise((coz) =>
    soket.emit("oda:olustur", { ad, oyuncuId: oyuncuKimligi() }, (y) => {
      if (y.tamam && y.kod) odayiKaydet(y.kod, ad);
      coz(y);
    }),
  );
}

export function odayaKatil(kod: string, ad: string): Promise<Yanit> {
  return new Promise((coz) =>
    soket.emit("oda:katil", { kod, ad, oyuncuId: oyuncuKimligi() }, (y) => {
      if (y.tamam && y.kod) odayiKaydet(y.kod, ad);
      coz(y);
    }),
  );
}

export function odadanAyril() {
  soket.emit("oda:ayril");
  odayiUnut();
}

export interface OdaDurumu {
  gorunum?: OdaGorunumu;
  /** Görünümün alındığı an (sayaç için). */
  alinma: number;
  bagli: boolean;
  bildirim?: string;
  bildirimiKapat: () => void;
  sifirla: () => void;
}

/** Sunucudan gelen oda görünümünü ve bağlantı durumunu izler; bağlantı gelince kayıtlı odaya geri döner. */
export function useOda(): OdaDurumu {
  const [gorunum, setGorunum] = useState<OdaGorunumu>();
  const [alinma, setAlinma] = useState(0);
  const [bagli, setBagli] = useState(soket.connected);
  const [bildirim, setBildirim] = useState<string>();

  useEffect(() => {
    const baglandi = () => {
      setBagli(true);
      const kayit = kayitliOda();
      if (kayit) {
        void odayaKatil(kayit.kod, kayit.ad).then((y) => {
          if (!y.tamam) {
            odayiUnut();
            setGorunum(undefined);
            setBildirim(y.hata);
          }
        });
      }
    };
    const koptu = () => setBagli(false);
    const durum = (g: OdaGorunumu) => {
      setGorunum(g);
      setAlinma(performance.now());
    };
    const bildir = (b: { metin: string }) => setBildirim(b.metin);
    soket.on("connect", baglandi);
    soket.on("disconnect", koptu);
    soket.on("durum", durum);
    soket.on("bildirim", bildir);
    if (soket.connected) baglandi();
    return () => {
      soket.off("connect", baglandi);
      soket.off("disconnect", koptu);
      soket.off("durum", durum);
      soket.off("bildirim", bildir);
    };
  }, []);

  return {
    gorunum,
    alinma,
    bagli,
    bildirim,
    bildirimiKapat: () => setBildirim(undefined),
    sifirla: () => setGorunum(undefined),
  };
}

export function titret(ms = 15) {
  if (localStorage.getItem("yol-titresim") === "kapali") return;
  navigator.vibrate?.(ms);
}

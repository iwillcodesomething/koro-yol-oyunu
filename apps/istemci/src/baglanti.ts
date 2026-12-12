import type { IstemciOlaylari, OdaGorunumu, SunucuOlaylari, Yanit } from "@yol/protokol";
import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { sunucuAdresi } from "./sunucu-adresi";

export type Soket = Socket<SunucuOlaylari, IstemciOlaylari>;

const adres = sunucuAdresi();
const secenekler = { transports: ["websocket", "polling"] };
export const soket: Soket = adres ? io(adres, secenekler) : io(secenekler);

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

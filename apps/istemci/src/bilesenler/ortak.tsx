import { GRUPLAR, type OdaGorunumu, type OyuncuOzeti } from "@yol/protokol";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { soket } from "../baglanti";
import { ses } from "../ses";

export function adBul(g: OdaGorunumu, id: string): string {
  return g.oyuncular.find((o) => o.id === id)?.ad ?? "Biri";
}

export function oyuncuBul(g: OdaGorunumu, id: string): OyuncuOzeti | undefined {
  return g.oyuncular.find((o) => o.id === id);
}

/** Takımın çoğul adı: "Kırmızılar". */
export function takimAdi(t: number): string {
  return GRUPLAR[t]?.cogul ?? "Takım";
}

/** Adları "Ayşe, Burak ve Cem" diye bağlar. */
export function adlariBagla(adlar: string[]): string {
  if (adlar.length <= 1) return adlar[0] ?? "";
  return `${adlar.slice(0, -1).join(", ")} ve ${adlar.at(-1)}`;
}

/** Oda sahibine: beklemeden sonraki adıma geç. */
export function GecDugmesi({ g, yazi = "Beklemeden geç" }: { g: OdaGorunumu; yazi?: string }) {
  if (!g.ben.host) return null;
  return (
    <button
      className="dugme sade gec"
      onClick={() => {
        ses.tik();
        soket.emit("oyun:gec");
      }}
    >
      {yazi}
    </button>
  );
}

/** Sayı değişince yumuşakça sayar; asla zıplamaz. */
export function Sayi({ deger, sure = 900, onEk = "" }: { deger: number; sure?: number; onEk?: string }) {
  const [gosterilen, setGosterilen] = useState(deger);
  const onceki = useRef(deger);
  useEffect(() => {
    const bas = onceki.current;
    onceki.current = deger;
    if (bas === deger) return;
    const t0 = performance.now();
    const sureMs = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : sure;
    let kare = 0;
    const adim = (t: number) => {
      const p = Math.min(1, (t - t0) / sureMs);
      const e = 1 - (1 - p) ** 3;
      setGosterilen(Math.round(bas + (deger - bas) * e));
      if (p < 1) kare = requestAnimationFrame(adim);
    };
    kare = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(kare);
  }, [deger, sure]);
  return (
    <span className="sayi-anim">
      {onEk}
      {gosterilen}
    </span>
  );
}

/** Benim otobüsümdeki ya da takımımdaki oyuncular. */
export function grubum(g: OdaGorunumu): OyuncuOzeti[] {
  return g.oyuncular.filter((o) => o.grup === g.ben.grup);
}

/** Ekranın ana başlık bloğu. */
export function Baslik({ ust, children, alt }: { ust?: ReactNode; children: ReactNode; alt?: ReactNode }) {
  return (
    <header className="baslik">
      {ust && <p className="baslik-ust">{ust}</p>}
      <h1>{children}</h1>
      {alt && <p className="baslik-alt">{alt}</p>}
    </header>
  );
}

import type { OdaGorunumu } from "@yol/protokol";
import { soket } from "../baglanti";
import { ses } from "../ses";

const BOSLUK = "___";

/** Doldur sorusunu boşluğu vurgulayarak çizer; `dolgu` verilirse boşluğa yazılır. */
export function Soru({ metin, dolgu }: { metin: string; dolgu?: string }) {
  const parcalar = metin.split(BOSLUK);
  if (parcalar.length !== 2) return <p className="soru">{metin}</p>;
  return (
    <p className="soru">
      {parcalar[0]}
      <span className={`bosluk ${dolgu ? "dolu" : ""}`}>{dolgu || " ".repeat(8)}</span>
      {parcalar[1]}
    </p>
  );
}

export const TUR_ADI = { doldur: "Boşluğu doldur", kimYapar: "Kim yapar?", kimYazdi: "Kim yazdı?" } as const;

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

export function adBul(g: OdaGorunumu, id: string): string {
  return g.oyuncular.find((o) => o.id === id)?.ad ?? "Biri";
}

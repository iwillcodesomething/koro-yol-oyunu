import type { OdaGorunumu } from "@yol/protokol";
import { useEffect } from "react";
import { takimAdi } from "../bilesenler/ortak";
import { ses } from "../ses";

/** El başlangıcı: herkesin ekranı aynı anda aynı renge döner. */
export function Anons({ g }: { g: OdaGorunumu }) {
  const el = g.el;
  useEffect(() => {
    if (el?.no === 1) ses.korna();
    else ses.el();
  }, [el?.no]);
  if (!el) return null;
  let renk = "hain";
  let baslik = "Hain Kim";
  let alt = "Kartını kimseye gösterme";
  if (el.tur === "kelime") {
    const sira = g.sarki?.sira ?? 0;
    renk = `g${sira}`;
    baslik = "Şarkı Savaşı";
    alt = `${takimAdi(sira)} başlıyor`;
  } else if (el.tur === "mirildan") {
    renk = "mirildan";
    baslik = "Mırıldan";
    alt = "Her takımdan biri şarkıyı sözsüz mırıldanır";
  } else if ((g.hain?.hainSayisi ?? 1) > 1) {
    alt = `Bu elde masa başına ${g.hain?.hainSayisi} hain var`;
  }
  return (
    <div className={`anons ${renk}`}>
      <p className="anons-el">
        El {el.no}
        <span>/{el.toplam}</span>
      </p>
      <h1 className="anons-baslik">{baslik}</h1>
      <p className="anons-alt">{alt}</p>
      {el.ikiKat && <p className="anons-rozet">Son el · puanlar iki kat</p>}
    </div>
  );
}

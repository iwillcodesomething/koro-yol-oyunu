import type { OdaGorunumu } from "@yol/protokol";
import { useEffect } from "react";
import { takimAdi } from "../bilesenler/ortak";
import { SahneResmi } from "../bilesenler/Sahne";
import { ses } from "../ses";

/** El başlangıcı: herkesin ekranı aynı anda aynı renge döner. */
export function Anons({ g }: { g: OdaGorunumu }) {
  const el = g.el;
  useEffect(() => {
    if (el?.no === 1 && el.mod === "sarki") ses.korna();
    else ses.el();
  }, [el?.no, el?.mod]);
  if (!el) return null;
  const h = g.hikaye;
  if (el.tur === "hikaye" && h?.sahne) {
    return (
      <div className="anons hikaye-anons">
        <p className="anons-el">
          Bölüm {h.bolum}
          <span>/{h.toplam}</span>
        </p>
        <SahneResmi resim={h.sahne.resim} />
        <h1 className="anons-yer">{h.sahne.yer}</h1>
        {h.tersKose && (
          <div className={`ters-kart t-${h.tersKose.id}`}>
            <b>{h.tersKose.baslik}</b>
            <span>{h.tersKose.metin}</span>
          </div>
        )}
        {el.ikiKat && <p className="anons-rozet">Son bölüm · puanlar iki kat</p>}
      </div>
    );
  }
  let renk = "mirildan";
  let baslik = "Mırıldan";
  let alt = "Her takımdan biri şarkıyı sözsüz mırıldanır";
  if (el.tur === "kelime") {
    const sira = g.sarki?.sira ?? 0;
    renk = `g${sira}`;
    baslik = "Şarkı Savaşı";
    alt = `${takimAdi(sira)} başlıyor`;
  } else if (el.mod === "hikaye") {
    baslik = "Mola";
    alt = "Hikâyeye kısa ara. Her takımdan biri mırıldanır, takımı bilir.";
  }
  return (
    <div className={`anons ${renk}`}>
      {el.mod === "sarki" && (
        <p className="anons-el">
          El {el.no}
          <span>/{el.toplam}</span>
        </p>
      )}
      <h1 className="anons-baslik">{baslik}</h1>
      <p className="anons-alt">{alt}</p>
      {el.ikiKat && <p className="anons-rozet">Son el · puanlar iki kat</p>}
    </div>
  );
}

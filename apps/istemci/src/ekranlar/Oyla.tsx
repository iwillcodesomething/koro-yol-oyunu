import type { OdaGorunumu } from "@yol/protokol";
import { useState } from "react";
import { soket } from "../baglanti";
import { Bekleyenler, OyuncuRozeti } from "../bilesenler/Oyuncu";
import { ses } from "../ses";
import { GecDugmesi, Soru, TUR_ADI } from "./ortak";

export function Oyla({ g }: { g: OdaGorunumu }) {
  const tur = g.tur!;
  const [bekleyen, setBekleyen] = useState<string>();
  const secili = bekleyen ?? tur.benimOyum;
  const secenekler = tur.secenekler ?? [];

  const sec = (id: string) => {
    if (id === secili) return;
    setBekleyen(id);
    ses.damga();
    soket.emit("oyun:oy", { secim: id }, (y) => {
      if (!y.tamam) {
        ses.hata();
        setBekleyen(undefined);
      }
    });
  };

  const baslik =
    tur.tur === "doldur" ? "En komiği hangisi?" : tur.tur === "kimYapar" ? tur.soru : "Bunu kim yazdı?";

  return (
    <div className={`oyla oyla-${tur.tur}`}>
      <p className="tur-adi">{TUR_ADI[tur.tur]}</p>
      {tur.tur === "doldur" && (
        <section className="bilet soru-bileti kucuk">
          <Soru metin={tur.soru} />
        </section>
      )}
      {tur.tur === "kimYazdi" && (
        <section className="bilet itiraf-bileti">
          <p className="itiraf-soru">{tur.soru}</p>
          <p className="itiraf">“{tur.gosterilen}”</p>
        </section>
      )}
      <h1 className={`oy-baslik ${tur.tur === "kimYapar" ? "buyuk-soru" : ""}`}>{baslik}</h1>

      {tur.oyVeremem ? (
        <section className="poker">
          <p className="poker-emoji" aria-hidden>🃏</p>
          <p>Bu senin cevabın. Poker yüzünü tak, kimseye belli etme.</p>
          <p className="not">Yanılan herkes sana puan yazar.</p>
        </section>
      ) : tur.tur === "doldur" ? (
        <ul className="cevap-biletleri">
          {secenekler.map((s, i) => (
            <li key={s.id} style={{ animationDelay: `${i * 0.05}s` }}>
              <button className={`cevap-bileti ${secili === s.id ? "secili" : ""}`} onClick={() => sec(s.id)}>
                <span>{s.metin}</span>
                {secili === s.id && <span className="damga" aria-label="oyun">Oy</span>}
              </button>
            </li>
          ))}
          {secenekler.length === 0 && <p className="not">Oylayacak cevap yok, bu turda izliyorsun.</p>}
        </ul>
      ) : (
        <div className="kisi-izgara">
          {secenekler.map((s) => {
            const o = g.oyuncular.find((x) => x.id === s.id);
            if (!o) return null;
            return (
              <button key={s.id} className={`kisi-dugme ${secili === s.id ? "secili" : ""}`} onClick={() => sec(s.id)}>
                <OyuncuRozeti o={o} />
                {secili === s.id && <span className="damga kucuk">{tur.tur === "kimYapar" ? "O!" : "Bu"}</span>}
              </button>
            );
          })}
        </div>
      )}

      <Bekleyenler oyuncular={g.oyuncular.filter((o) => o.bagli || o.bot)} />
      <GecDugmesi g={g} yazi="Oylamayı bitir" />
    </div>
  );
}

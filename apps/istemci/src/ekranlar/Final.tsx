import type { OdaGorunumu } from "@yol/protokol";
import { useEffect, useState } from "react";
import { soket } from "../baglanti";
import { oyuncuBul, Sayi, takimAdi } from "../bilesenler/ortak";
import { ses } from "../ses";

export function Final({ g, cikis }: { g: OdaGorunumu; cikis: () => void }) {
  const f = g.final!;
  const [acik, setAcik] = useState(false);
  useEffect(() => {
    ses.final();
    const t = setTimeout(() => setAcik(true), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 400);
    return () => clearTimeout(t);
  }, []);

  const podyum = f.siralama.slice(0, 3).map((id) => oyuncuBul(g, id));
  const kazananTakim = f.takimSiralama[0];
  const bizKazandik = f.mod === "sarki" && kazananTakim === g.ben.grup;

  return (
    <div className={`final ${acik ? "acik" : ""}`}>
      {f.mod === "sarki" && kazananTakim !== undefined ? (
        <section className={`sampiyon-takim g${kazananTakim}`}>
          <p className="final-ust">Şampiyon</p>
          <h1>{takimAdi(kazananTakim)}</h1>
          {bizKazandik && <p className="biz-kazandik">Siz kazandınız</p>}
          <ol className="takim-sirasi">
            {f.takimSiralama.map((t, i) => (
              <li key={t} className={`g${t}`}>
                <span>
                  {i + 1}. {takimAdi(t)}
                </span>
                <Sayi deger={acik ? (g.takimPuanlari[t] ?? 0) : 0} sure={1200} />
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <p className="final-ust tek">Oyun bitti</p>
      )}

      <section className="podyum" aria-label="İlk üç">
        {[1, 0, 2].map((i) => {
          const o = podyum[i];
          if (!o) return <div key={i} className="basamak bos" />;
          return (
            <div key={o.id} className={`basamak b${i + 1} ${o.id === g.ben.id ? "ben" : ""}`}>
              <span className="basamak-emoji" aria-hidden>
                {o.emoji}
              </span>
              <span className="basamak-ad">{o.ad}</span>
              <span className="basamak-puan">
                <Sayi deger={acik ? o.puan : 0} sure={1200} />
              </span>
              <span className="basamak-blok">{i + 1}</span>
            </div>
          );
        })}
      </section>

      {f.oduller.length > 0 && (
        <section className="oduller">
          {f.oduller.map((od) => {
            const o = oyuncuBul(g, od.oyuncuId);
            return (
              <div key={od.baslik} className="odul">
                <span className="odul-emoji" aria-hidden>
                  {od.emoji}
                </span>
                <div>
                  <b>{od.baslik}</b>
                  <span>
                    {o?.ad ?? "Biri"} · {od.aciklama}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <ol className="siralama">
        {f.siralama.slice(3).map((id, i) => {
          const o = oyuncuBul(g, id);
          if (!o) return null;
          return (
            <li key={id} className={id === g.ben.id ? "ben" : ""}>
              <span className="sira-no">{i + 4}</span>
              <span aria-hidden>{o.emoji}</span>
              <span className="sira-ad">{o.ad}</span>
              <span className="sira-puan">{o.puan}</span>
            </li>
          );
        })}
      </ol>

      <div className="final-dugmeler">
        {g.ben.host && (
          <button
            className="dugme ana genis buyuk"
            onClick={() => {
              ses.tik();
              soket.emit("oyun:lobiyeDon");
            }}
          >
            Bir el daha
          </button>
        )}
        {!g.ben.host && <p className="not orta">Oda sahibi yeni oyunu açınca buradan devam.</p>}
        <button className="dugme sade" onClick={cikis}>
          Odadan çık
        </button>
      </div>
    </div>
  );
}

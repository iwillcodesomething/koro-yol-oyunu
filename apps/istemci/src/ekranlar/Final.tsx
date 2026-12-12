import type { OdaGorunumu } from "@yol/protokol";
import { useEffect, useState } from "react";
import { soket } from "../baglanti";
import { adBul, oyuncuBul, Sayi, takimAdi } from "../bilesenler/ortak";
import { SahneResmi } from "../bilesenler/Sahne";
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
  const bizKazandik = kazananTakim !== undefined && kazananTakim === g.ben.grup;

  return (
    <div className={`final ${acik ? "acik" : ""}`}>
      {f.manset && (
        <section className="gazete">
          <p className="gazete-ad">Yol Gazetesi · Son baskı</p>
          <h1 className="manset">{f.manset}</h1>
        </section>
      )}

      {f.gorevler && f.gorevler.length > 0 && (
        <section className="gorevler" aria-label="Gizli görevler">
          <h2>Gizli görevler açıldı</h2>
          <ul>
            {f.gorevler.map((gv, i) => (
              <li key={gv.oyuncuId} className={`${gv.tamam ? "tuttu" : "tutmadi"} ${gv.oyuncuId === g.ben.id ? "ben" : ""}`} style={{ animationDelay: `${600 + i * 220}ms` }}>
                <span className="gorev-isaret" aria-label={gv.tamam ? "tuttu" : "tutmadı"}>
                  {gv.tamam ? "✓" : "✗"}
                </span>
                <span>
                  <b>{adBul(g, gv.oyuncuId)}</b> {gv.metin}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {kazananTakim !== undefined ? (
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
        !f.manset && <p className="final-ust tek">Oyun bitti</p>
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

      {f.ozet && f.ozet.length > 0 && (
        <section className="yol-ozeti" aria-label="Yolun hikâyesi">
          <h2>Yolun hikâyesi</h2>
          <ol>
            {f.ozet.map((o) => (
              <li key={o.bolum}>
                <SahneResmi resim={o.resim} kucuk />
                <div>
                  <span className="ozet-yer">
                    {o.bolum}. {o.yer}
                  </span>
                  <p>{o.metin}</p>
                </div>
              </li>
            ))}
          </ol>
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

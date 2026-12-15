/**
 * Final: önce hikâyenin sonu, sonra yolculuk sahne sahne (çizimi ve verilen kararla), en sonda sıralama ve ödüller.
 * Her sayfa ekrana sığar; ileri geri düğmeyle gezilir.
 */
import type { HikayeSayfasi, OdaGorunumu } from "@yol/protokol";
import { useEffect, useState } from "react";
import { soket } from "../baglanti";
import { Bas } from "../bilesenler/Oyuncu";
import { adBul, oyuncuBul, takimAdi } from "../bilesenler/ortak";
import { SahneResmi } from "../bilesenler/Sahne";
import { ses } from "../ses";

function Sonuclar({ g }: { g: OdaGorunumu }) {
  const f = g.final!;
  const ilkler = f.siralama.slice(0, 5);
  const benimSiram = f.siralama.indexOf(g.ben.id) + 1;
  return (
    <div className="sonuclar">
      {f.takimSiralama.length > 1 && (
        <p className="takim-sonucu">
          {takimAdi(f.takimSiralama[0]!)} birinci
          {f.takimSiralama[0] === g.ben.grup ? ", siz de varsınız." : "."}
        </p>
      )}
      <ol className="siralama">
        {ilkler.map((id, i) => {
          const o = oyuncuBul(g, id);
          if (!o) return null;
          return (
            <li key={id} className={id === g.ben.id ? "ben" : ""}>
              <span className="no">{i + 1}</span>
              <Bas o={o} boy="kucuk" />
              <span className="ad">{o.ad}</span>
              <span className="puan">{o.puan}</span>
            </li>
          );
        })}
      </ol>
      {benimSiram > 5 && (
        <p className="benim-siram">
          Sen {benimSiram}. oldun, {oyuncuBul(g, g.ben.id)?.puan ?? 0} puan.
        </p>
      )}
      {f.oduller.length > 0 && (
        <ul className="oduller">
          {f.oduller.map((od) => (
            <li key={od.baslik}>
              <b>{od.baslik}</b>
              <span>
                {adBul(g, od.oyuncuId)}, {od.aciklama}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type Sayfa = { tur: "son" } | { tur: "sahne"; sayfa: HikayeSayfasi } | { tur: "sonuc" };

export function Final({ g, cikis }: { g: OdaGorunumu; cikis: () => void }) {
  const f = g.final!;
  const h = f.hikaye;
  const sayfalar: Sayfa[] = h ? [{ tur: "son" }, ...h.sayfalar.map((sayfa): Sayfa => ({ tur: "sahne", sayfa })), { tur: "sonuc" }] : [{ tur: "sonuc" }];
  const toplam = sayfalar.length;
  const [no, setNo] = useState(0);
  useEffect(() => {
    ses.final();
  }, []);
  const sayfa = sayfalar[no] ?? { tur: "sonuc" };
  const sonResim = h?.sayfalar.at(-1)?.resim ?? "otobus";
  const sonSayfa = no === toplam - 1;
  const git = (n: number) => {
    ses.kart();
    setNo(Math.max(0, Math.min(toplam - 1, n)));
  };

  return (
    <div className="ekran final">
      <header className="final-basi">
        <p className="etiket">{sayfa.tur === "son" ? "Hikâyenin sonu" : sayfa.tur === "sahne" ? "Yolculuk" : "Puanlar"}</p>
        {toplam > 1 && (
          <div className="sayfa-noktalari" aria-label={`${toplam} sayfadan ${no + 1}.`}>
            {Array.from({ length: toplam }, (_, i) => (
              <span key={i} className={i === no ? "acik" : ""} />
            ))}
          </div>
        )}
      </header>

      {sayfa.tur === "son" && h ? (
        <article className="sayfa son-sayfa">
          <SahneResmi resim={sonResim} />
          <h1 className="son-baslik">{h.son.baslik}</h1>
          <div className="sayfa-metni">
            {h.son.satirlar.map((s, i) => (
              <p key={i} className="hikaye-satiri">
                {s}
              </p>
            ))}
          </div>
        </article>
      ) : sayfa.tur === "sahne" ? (
        <article className="sayfa" key={sayfa.sayfa.no}>
          <SahneResmi resim={sayfa.sayfa.resim} />
          <p className="durak-ad">
            <span className="durak-no">{sayfa.sayfa.no}</span>
            <span>{sayfa.sayfa.yer}</span>
          </p>
          <div className="sayfa-metni">
            {sayfa.sayfa.satirlar.map((s, i) => (
              <p key={i} className="hikaye-satiri">
                {s}
              </p>
            ))}
          </div>
          {sayfa.sayfa.karar && <p className="karar">{sayfa.sayfa.karar}</p>}
        </article>
      ) : (
        <Sonuclar g={g} />
      )}

      <footer className="alt">
        {toplam > 1 && (
          <div className="sayfa-dugmeler">
            <button className="dugme ikincil" disabled={no === 0} onClick={() => git(no - 1)}>
              Geri
            </button>
            {!sonSayfa && (
              <button className="dugme ana" onClick={() => git(no + 1)}>
                {no === 0 ? "Yolculuğu oku" : no === toplam - 2 ? "Puanlar" : "İleri"}
              </button>
            )}
          </div>
        )}
        {(sonSayfa || toplam === 1) && (
          <div className="sayfa-dugmeler">
            {g.ben.host ? (
              <button
                className="dugme ana"
                onClick={() => {
                  ses.tik();
                  soket.emit("oyun:lobiyeDon");
                }}
              >
                Yeni oyun
              </button>
            ) : (
              <p className="aciklama">Yeni oyunu oda sahibi açar.</p>
            )}
            <button className="dugme sade" onClick={cikis}>
              Odadan çık
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}

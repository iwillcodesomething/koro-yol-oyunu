import type { OdaGorunumu } from "@yol/protokol";
import { soket, titret } from "../baglanti";
import { Sayac } from "../bilesenler/Sayac";

export function Tanisma({ g, alinma }: { g: OdaGorunumu; alinma: number }) {
  const k = g.ben.karakter;
  const ben = g.oyuncular.find((o) => o.id === g.ben.id);
  const hazirSayisi = g.oyuncular.filter((o) => o.hazir || !o.bagli).length;
  return (
    <div className="tanisma">
      <Sayac kalanMs={g.kalanMs} alinma={alinma} toplamMs={45_000} />
      {k && (
        <section className="kart karakter-karti">
          <span className="karakter-emoji">{k.emoji}</span>
          <span className="etiket">Bu oyunda sen</span>
          <h1>{k.arketip}</h1>
          <p className="tuhaflik">{k.tuhaflik}</p>
          <div className="gizli-hedef">
            <span className="etiket">🔒 Gizli hedefin (sadece sen görüyorsun)</span>
            <p>{k.gizliHedef}</p>
          </div>
        </section>
      )}

      <section className="kart">
        <h2>Yol arkadaşların</h2>
        <ul className="oyuncu-listesi">
          {g.oyuncular
            .filter((o) => o.id !== g.ben.id)
            .map((o) => (
              <li key={o.id}>
                <span>{o.karakter?.emoji}</span>
                <span className="ad">
                  {o.ad} <small>{o.karakter?.arketip}</small>
                </span>
                {o.hazir && <span className="rozet olumlu">hazır</span>}
              </li>
            ))}
        </ul>
      </section>

      {ben?.hazir ? (
        <p className="bekleme">Diğerleri bekleniyor ({hazirSayisi}/{g.oyuncular.length})</p>
      ) : (
        <button
          className="dugme buyuk"
          onClick={() => {
            titret();
            soket.emit("oyun:hazir");
          }}
        >
          Hazırım
        </button>
      )}
    </div>
  );
}

import type { OdaGorunumu } from "@yol/protokol";
import { soket } from "../baglanti";
import { SahneGorseli } from "../bilesenler/SahneGorseli";

function puanMetni(n: number) {
  return n > 0 ? `+${n}` : n < 0 ? `${n}` : "±0";
}

export function Hikaye({ g }: { g: OdaGorunumu }) {
  const sahne = g.sahne!;
  const bolum = g.sonBolum;
  const sonTur = sahne.tur >= sahne.turSayisi;
  return (
    <div className="hikaye">
      <div className="tur-bilgisi">
        <span>Tur {sahne.tur}/{sahne.turSayisi}</span>
        <span>{sahne.senaryoAd}</span>
      </div>
      <section className="kart sahne-karti">
        <SahneGorseli duygu={sahne.duygu} zaman={sahne.zaman} emojiler={sahne.emojiler} ad={sahne.ad} />
        <p className="hikaye-metni">{bolum?.metin}</p>
      </section>

      {bolum && (
        <section className="kart">
          <h2>Bu turda olanlar</h2>
          <ul className="hamle-listesi">
            {bolum.hamleler.map((h) => (
              <li key={h.yapanId} className={h.yapanId === g.ben.id ? "benim" : ""}>
                <span className="eylem-emoji">{h.emoji}</span>
                <span className="hamle-metin">
                  <strong>{h.yapanAd}</strong> → {h.hedefAd}
                  <small>
                    {h.eylemAd} · {h.sonuc === "basari" ? "başarılı" : "ters tepti"}
                    {h.otomatik ? " · süre doldu" : ""}
                  </small>
                </span>
                <span className={`rozet ${h.sonuc === "basari" ? "olumlu" : "olumsuz"}`}>{puanMetni(h.puanYapan)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="kart">
        <h2>Puanlar</h2>
        <ol className="puan-tablosu">
          {[...g.oyuncular]
            .sort((a, b) => b.puan - a.puan)
            .map((o) => (
              <li key={o.id} className={o.id === g.ben.id ? "benim" : ""}>
                <span>{o.karakter?.emoji} {o.ad}</span>
                <strong>{o.puan}</strong>
              </li>
            ))}
        </ol>
      </section>

      {g.ben.host ? (
        <button className="dugme buyuk yapiskan" onClick={() => soket.emit("oyun:devam")}>
          {sonTur ? "Finale geç" : "Sonraki tur"}
        </button>
      ) : (
        <p className="bekleme">Oda sahibi herkes okuyunca devam edecek.</p>
      )}
    </div>
  );
}

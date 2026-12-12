import type { OdaGorunumu } from "@yol/protokol";
import { useState } from "react";
import { soket, titret } from "../baglanti";
import { SahneGorseli } from "../bilesenler/SahneGorseli";
import { Sayac } from "../bilesenler/Sayac";

export function Secim({ g, alinma }: { g: OdaGorunumu; alinma: number }) {
  const sahne = g.sahne!;
  const el = g.ben.el ?? [];
  const gonderilen = g.ben.secim;
  const [kart, setKart] = useState<string | undefined>(gonderilen?.kartId);
  const [hedef, setHedef] = useState<string | undefined>(gonderilen?.hedefId);
  const [duzenle, setDuzenle] = useState(!gonderilen);
  const [hata, setHata] = useState<string>();

  const digerleri = g.oyuncular.filter((o) => o.id !== g.ben.id);
  const secenSayisi = g.oyuncular.filter((o) => o.secimYapti).length;
  const ad = (id?: string) => g.oyuncular.find((o) => o.id === id)?.ad;
  const kartAdi = (id?: string) => el.find((k) => k.id === id);

  const gonder = () => {
    if (!kart || !hedef) return;
    titret(30);
    soket.emit("oyun:hamle", { kartId: kart, hedefId: hedef }, (y) => {
      if (y.tamam) setDuzenle(false);
      else setHata(y.hata);
    });
  };

  return (
    <div className="secim">
      <div className="tur-bilgisi">
        <span>Tur {sahne.tur}/{sahne.turSayisi}</span>
        <Sayac kalanMs={g.kalanMs} alinma={alinma} toplamMs={30_000} />
      </div>

      <section className="kart sahne-karti">
        <SahneGorseli duygu={sahne.duygu} zaman={sahne.zaman} emojiler={sahne.emojiler} ad={sahne.ad} />
        {g.giris && <p className="giris-metni">{g.giris}</p>}
        <p className="hikaye-metni">{sahne.metin}</p>
      </section>

      {gonderilen && !duzenle ? (
        <section className="kart gonderildi">
          <p>
            Hamlen hazır: <strong>{kartAdi(gonderilen.kartId)?.emoji} {kartAdi(gonderilen.kartId)?.ad}</strong> →{" "}
            <strong>{ad(gonderilen.hedefId)}</strong>
          </p>
          <p className="bekleme">Diğerleri bekleniyor ({secenSayisi}/{g.oyuncular.length})</p>
          <button className="dugme metin" onClick={() => setDuzenle(true)}>Değiştir</button>
        </section>
      ) : (
        <>
          <section>
            <h2 className="baslik-kucuk">1. Kartını seç</h2>
            <div className="kartlar">
              {el.map((k) => (
                <button
                  key={k.id}
                  className={`eylem-karti ${kart === k.id ? "secili" : ""}`}
                  aria-pressed={kart === k.id}
                  onClick={() => {
                    titret();
                    setKart(k.id);
                  }}
                >
                  <span className="eylem-emoji">{k.emoji}</span>
                  <strong>{k.ad}</strong>
                  <small>{k.aciklama}</small>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="baslik-kucuk">2. Kime?</h2>
            <div className="hedefler">
              {digerleri.map((o) => (
                <button
                  key={o.id}
                  className={`hedef ${hedef === o.id ? "secili" : ""}`}
                  aria-pressed={hedef === o.id}
                  onClick={() => {
                    titret();
                    setHedef(o.id);
                  }}
                >
                  <span>{o.karakter?.emoji}</span> {o.ad}
                </button>
              ))}
            </div>
          </section>

          <button className="dugme buyuk yapiskan" disabled={!kart || !hedef} onClick={gonder}>
            {kart && hedef ? `${kartAdi(kart)?.ad} → ${ad(hedef)}` : "Kart ve kişi seç"}
          </button>
          {hata && <p className="hata">{hata}</p>}
        </>
      )}
    </div>
  );
}

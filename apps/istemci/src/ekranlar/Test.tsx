/**
 * Kişilik testi: on sekiz kısa soru, her biri tek dokunuş. Cevaplar bu telefonda kalır.
 * Sonuç bir "yol tipi": oyunda gizli dileğin, sahnelerde yalnız senin gördüğün satırlar ve kişisel kapanışın buna göre gelir.
 */
import { belirginEksenler, eksenHesapla, tipBul, type Kisilik } from "@yol/motor";
import { useState } from "react";
import kisilikHam from "../../../../content/kisilik.json";
import { profilOku, profilYaz } from "../profil";
import { ses } from "../ses";

const K = kisilikHam as unknown as Kisilik;

/** Testin bittiği sayılan cevap sayısı (sunucudaki kuralla aynı: üçte iki). */
export const TEST_YETER = Math.ceil((K.sorular.length * 2) / 3);

export function cevapliSayisi(): number {
  const p = profilOku();
  return p ? K.sorular.filter((s) => typeof p.cevaplar[s.id] === "number").length : 0;
}

export function testTipim(): { ad: string; ozet: string; belirgin: string[] } | undefined {
  const p = profilOku();
  if (!p || cevapliSayisi() < TEST_YETER) return undefined;
  const puan = eksenHesapla(K, p.cevaplar, p.ayar);
  const t = tipBul(K, puan);
  return { ad: t.ad, ozet: t.ozet, belirgin: belirginEksenler(K, puan, 3) };
}

export function Test({ kapat }: { kapat: () => void }) {
  const [cevaplar, setCevaplar] = useState<Record<string, number>>(() => ({ ...(profilOku()?.cevaplar ?? {}) }));
  const ilkBos = K.sorular.findIndex((s) => cevaplar[s.id] === undefined);
  const [no, setNo] = useState(ilkBos === -1 ? K.sorular.length : ilkBos);
  const kaydet = (c: Record<string, number>) => profilYaz({ ...(profilOku() ?? {}), cevaplar: c });
  const soru = K.sorular[no];

  if (!soru) {
    const tip = testTipim();
    return (
      <div className="ekran test-ekrani sonuc">
        <header className="test-basi">
          <p className="etiket">Yol tipin</p>
        </header>
        {tip ? (
          <section className="tip-karti">
            <h1 className="tip-ad">{tip.ad}</h1>
            <p className="hikaye-satiri">{tip.ozet}</p>
            {tip.belirgin.length > 0 && (
              <p className="tip-izler">
                {tip.belirgin.map((b) => (
                  <span key={b}>{b}</span>
                ))}
              </p>
            )}
            <p className="aciklama">
              Oyunda gizli dileğin, sahnelerde yalnız senin telefonunda çıkan satırlar ve yolculuğun sonundaki kapanışın bu tipe göre gelir. Her oyundan sonra
              nasıl oynadığına bakıp seni biraz daha iyi tanır.
            </p>
          </section>
        ) : (
          <section className="tip-karti">
            <h1 className="tip-ad">Yarım kaldı</h1>
            <p className="aciklama">En az {TEST_YETER} soruyu cevaplayınca tipin çıkar.</p>
          </section>
        )}
        <footer className="alt">
          <div className="sayfa-dugmeler">
            <button
              className="dugme sade"
              onClick={() => {
                ses.kart();
                setCevaplar({});
                kaydet({});
                setNo(0);
              }}
            >
              Baştan çöz
            </button>
            <button className="dugme ana" onClick={kapat}>
              Tamam
            </button>
          </div>
        </footer>
      </div>
    );
  }

  const sec = (i: number) => {
    ses.tik();
    const yeni = { ...cevaplar, [soru.id]: i };
    setCevaplar(yeni);
    kaydet(yeni);
    const sonraki = K.sorular.findIndex((s, j) => j > no && yeni[s.id] === undefined);
    setNo(sonraki === -1 ? (K.sorular.findIndex((s) => yeni[s.id] === undefined) === -1 ? K.sorular.length : no + 1) : sonraki);
  };

  return (
    <div className="ekran test-ekrani">
      <header className="test-basi">
        <p className="etiket">
          Kişilik testi <span className="test-no">{no + 1}/{K.sorular.length}</span>
        </p>
        <div className="test-cizgi" aria-hidden>
          <div style={{ width: `${Math.round((Object.keys(cevaplar).length / K.sorular.length) * 100)}%` }} />
        </div>
      </header>
      <h1 className="soru-metni" key={soru.id}>
        {soru.soru}
      </h1>
      <div className="secenekler">
        {soru.secenekler.map((s, i) => (
          <button key={s.metin} className={`secenek ${cevaplar[soru.id] === i ? "secili" : ""}`} aria-pressed={cevaplar[soru.id] === i} onClick={() => sec(i)}>
            {s.metin}
          </button>
        ))}
      </div>
      <footer className="alt">
        <div className="sayfa-dugmeler">
          <button className="dugme ikincil" disabled={no === 0} onClick={() => setNo(no - 1)}>
            Geri
          </button>
          <button className="dugme sade" onClick={kapat}>
            Sonra bitiririm
          </button>
        </div>
      </footer>
    </div>
  );
}

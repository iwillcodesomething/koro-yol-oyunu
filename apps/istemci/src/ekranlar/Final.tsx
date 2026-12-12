import type { OdaGorunumu } from "@yol/protokol";
import { useEffect, useState } from "react";
import { soket } from "../baglanti";
import { OyuncuRozeti } from "../bilesenler/Oyuncu";
import { ses, titret } from "../ses";

export function Final({ g, cikis }: { g: OdaGorunumu; cikis: () => void }) {
  const f = g.final!;
  const [satir, setSatir] = useState(0);
  const [paylasildi, setPaylasildi] = useState(false);
  const bitti = satir >= f.destan.length;

  useEffect(() => {
    if (bitti) {
      ses.kazandi();
      titret([40, 60, 40, 60, 120]);
      return;
    }
    const t = setTimeout(() => setSatir((s) => s + 1), satir === 0 ? 900 : 1700);
    return () => clearTimeout(t);
  }, [satir, bitti]);

  const oyuncu = (id: string) => g.oyuncular.find((o) => o.id === id);
  const birinci = oyuncu(f.siralama[0] ?? "");

  const paylas = async () => {
    const metin = `Yol Hikâyesi\n\n${f.destan.join("\n")}`;
    try {
      if (navigator.share) await navigator.share({ title: "Yol Hikâyesi", text: metin });
      else {
        await navigator.clipboard.writeText(metin);
        setPaylasildi(true);
      }
    } catch {
      /* vazgeçti */
    }
  };

  return (
    <div className="final">
      <section className="defter">
        <p className="defter-baslik">Yol defteri</p>
        <ol className="destan">
          {f.destan.slice(0, Math.max(satir, 0)).map((d, i) => (
            <li key={i} className="destan-cumlesi">{d}</li>
          ))}
        </ol>
        {!bitti && (
          <button className="dugme sade" onClick={() => setSatir(f.destan.length)}>
            Hepsini göster
          </button>
        )}
      </section>

      {bitti && (
        <>
          {birinci && (
            <section className="sampiyon">
              <span className="dev-emoji" aria-hidden>{birinci.emoji}</span>
              <p className="sampiyon-ad">{birinci.ad}</p>
              <span className="damga buyuk">Yolun Yıldızı</span>
            </section>
          )}

          <ul className="oduller">
            {f.oduller
              .filter((o) => o.baslik !== "Yolun Yıldızı")
              .map((o, i) => {
                const k = oyuncu(o.oyuncuId);
                return (
                  <li key={o.baslik} className="odul" style={{ animationDelay: `${0.3 + i * 0.25}s` }}>
                    <span className="odul-emoji" aria-hidden>{o.emoji}</span>
                    <span className="odul-baslik">{o.baslik}</span>
                    <span className="odul-kisi">{k?.ad ?? "?"}</span>
                    <span className="odul-aciklama">{o.aciklama}</span>
                  </li>
                );
              })}
          </ul>

          <ol className="siralama">
            {f.siralama.map((id, i) => {
              const o = oyuncu(id);
              if (!o) return null;
              return (
                <li key={id} className={id === g.ben.id ? "ben" : ""}>
                  <span className="sira-no">{i + 1}</span>
                  <OyuncuRozeti o={o} kucuk />
                  <span className="sira-puan">{o.puan}</span>
                </li>
              );
            })}
          </ol>

          <div className="final-dugmeler">
            {g.ben.host ? (
              <button
                className="dugme ana"
                onClick={() => {
                  ses.korna();
                  soket.emit("oyun:lobiyeDon");
                }}
              >
                Bir el daha
              </button>
            ) : (
              <p className="not">Yeni eli oda sahibi başlatır.</p>
            )}
            <button className="dugme" onClick={paylas}>{paylasildi ? "Kopyalandı" : "Yol defterini paylaş"}</button>
            <button className="dugme sade" onClick={cikis}>Odadan in</button>
          </div>
        </>
      )}
    </div>
  );
}

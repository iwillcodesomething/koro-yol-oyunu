import type { OdaGorunumu } from "@yol/protokol";
import { useState } from "react";
import { soket } from "../baglanti";

const MADALYA = ["🥇", "🥈", "🥉"];

export function Sonuc({ g }: { g: OdaGorunumu }) {
  const s = g.sonuc!;
  const [mesaj, setMesaj] = useState<string>();
  const [tamHikaye, setTamHikaye] = useState(false);

  const metin = [`Yol Hikâyesi: ${s.senaryoAd}`, "", ...s.hikaye.map((h) => h.metin), "", "Sıralama:"]
    .concat(s.siralama.map((x, i) => `${i + 1}. ${x.ad} (${x.karakter.arketip}) ${x.puan} puan`))
    .join("\n");

  const paylas = async () => {
    if (navigator.share) {
      await navigator.share({ title: "Yol Hikâyesi", text: metin }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(metin).then(
        () => setMesaj("Hikâye kopyalandı"),
        () => setMesaj("Kopyalanamadı"),
      );
    }
  };

  return (
    <div className="sonuc">
      <section className="kart final">
        <span className="etiket">Final</span>
        <p className="hikaye-metni">{s.final}</p>
      </section>

      <section className="kart">
        <h2>Sıralama</h2>
        <ol className="siralama">
          {s.siralama.map((x, i) => (
            <li key={x.id} className={x.id === g.ben.id ? "benim" : ""}>
              <div className="siralama-ust">
                <span className="madalya">{MADALYA[i] ?? `${i + 1}.`}</span>
                <span className="ad">
                  {x.karakter.emoji} {x.ad} <small>{x.karakter.arketip}</small>
                </span>
                <strong>{x.puan}</strong>
              </div>
              <p className="hedef-satiri">
                {x.hedefTamam ? "✅" : "❌"} {x.gizliHedef}
                {x.hedefTamam ? ` (+${x.hedefBonusu})` : ""}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="kart">
        <button className="dugme metin" onClick={() => setTamHikaye((x) => !x)}>
          {tamHikaye ? "Hikâyeyi gizle" : "Hikâyenin tamamını oku"}
        </button>
        {tamHikaye && (
          <div className="tam-hikaye">
            {s.hikaye.map((h, i) => (
              <p key={i} className={`parca-${h.tip}`}>
                {h.tip === "sahne" && <strong className="tur-etiketi">Tur {h.tur}. </strong>}
                {h.metin}
              </p>
            ))}
          </div>
        )}
      </section>

      <button className="dugme ikincil buyuk" onClick={() => void paylas()}>Hikâyeyi paylaş</button>
      {mesaj && <p className="ipucu">{mesaj}</p>}
      {g.ben.host ? (
        <button className="dugme buyuk" onClick={() => soket.emit("oyun:lobiyeDon")}>Yeni oyun</button>
      ) : (
        <p className="bekleme">Oda sahibi yeni oyun başlatabilir.</p>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { useOda } from "./baglanti";
import { Ayarlar } from "./bilesenler/Ayarlar";
import { Giris } from "./ekranlar/Giris";
import { Hikaye } from "./ekranlar/Hikaye";
import { Lobi } from "./ekranlar/Lobi";
import { Secim } from "./ekranlar/Secim";
import { Sonuc } from "./ekranlar/Sonuc";
import { Tanisma } from "./ekranlar/Tanisma";
import { sunucuAdresi, UYGULAMA_ICINDE } from "./sunucu-adresi";

export function Uygulama() {
  const oda = useOda();
  const { gorunum } = oda;
  const [ayarAcik, setAyarAcik] = useState(false);

  useEffect(() => {
    if (!oda.bildirim) return;
    const t = setTimeout(oda.bildirimiKapat, 4000);
    return () => clearTimeout(t);
  }, [oda.bildirim, oda.bildirimiKapat]);

  let ekran;
  if (!gorunum) ekran = <Giris />;
  else if (gorunum.faz === "lobi") ekran = <Lobi g={gorunum} cikis={oda.sifirla} />;
  else if (gorunum.faz === "tanisma") ekran = <Tanisma g={gorunum} alinma={oda.alinma} />;
  else if (gorunum.faz === "secim") ekran = <Secim key={gorunum.sahne?.tur} g={gorunum} alinma={oda.alinma} />;
  else if (gorunum.faz === "hikaye") ekran = <Hikaye g={gorunum} />;
  else ekran = <Sonuc g={gorunum} />;

  return (
    <div className="uygulama">
      <header className="ust">
        <span className="logo">🚌 Yol Hikâyesi</span>
        {gorunum && <span className="ust-kod">Oda: {gorunum.kod}</span>}
        <button className="ikon-dugme" aria-label="Ayarlar" onClick={() => setAyarAcik((x) => !x)}>
          ⚙️
        </button>
      </header>
      {ayarAcik && <Ayarlar kapat={() => setAyarAcik(false)} />}
      {!oda.bagli &&
        (UYGULAMA_ICINDE && !gorunum ? (
          <div className="serit uyari">
            Sunucuya bağlanılıyor… Ücretsiz sunucu uyuyorsa bu bir dakika sürebilir. Adres: {sunucuAdresi() ?? "yok"} (⚙️ ile değiştirebilirsin)
          </div>
        ) : (
          <div className="serit uyari">Bağlantı koptu, yeniden bağlanılıyor…</div>
        ))}
      {oda.bildirim && (
        <div className="serit bilgi" role="status" onClick={oda.bildirimiKapat}>
          {oda.bildirim}
        </div>
      )}
      <main className="icerik">{ekran}</main>
    </div>
  );
}

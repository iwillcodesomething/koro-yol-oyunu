import { EN_AZ_OYUNCU, EN_AZ_TUR, EN_COK_TUR, type OdaGorunumu } from "@yol/protokol";
import { useState } from "react";
import { odadanAyril, soket } from "../baglanti";
import { OyuncuRozeti } from "../bilesenler/Oyuncu";
import { QrKod } from "../bilesenler/QrKod";
import { ses } from "../ses";
import { webAdresi } from "../sunucu-adresi";
import { useYerelOda } from "../yerel-durum";

export function Lobi({ g, cikis }: { g: OdaGorunumu; cikis: () => void }) {
  const [mesaj, setMesaj] = useState<string>();
  const host = g.ben.host;
  const eksik = Math.max(0, EN_AZ_OYUNCU - g.oyuncular.length);
  const yerel = useYerelOda();
  const yerelAdresler = yerel ? yerel.adresler.map((a) => `${a}:${yerel.port}`) : [];
  const baglanti = yerel ? yerelAdresler[0] && `http://${yerelAdresler[0]}/?oda=${g.kod}` : `${webAdresi()}/?oda=${g.kod}`;
  const botlar = g.oyuncular.filter((o) => o.bot).length;

  const paylas = async () => {
    if (!baglanti) return;
    ses.tik();
    const metin = `Otobüse bin! Oda kodu ${g.kod}`;
    if (navigator.share) await navigator.share({ title: "Yol Hikâyesi", text: metin, url: baglanti }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(`${metin}\n${baglanti}`).catch(() => {});
      setMesaj("Bağlantı kopyalandı");
    }
  };

  const emit = (f: () => void) => () => {
    ses.tik();
    f();
  };

  return (
    <div className="lobi">
      {host && (
        <section className="bilet qr-bileti">
          {baglanti ? (
            <>
              <QrKod metin={baglanti} boyut={260} />
              <p className="qr-not">
                {yerel ? "Hotspot'a bağlan, kamerayla okut. Uygulama gerekmez." : "Kamerayla okut ya da kodu yaz."}
              </p>
              {yerel ? (
                <p className="adres">{yerelAdresler.join("   ")}</p>
              ) : (
                <button className="dugme ikincil" onClick={() => void paylas()}>Bağlantıyı paylaş</button>
              )}
            </>
          ) : (
            <p className="qr-not">Hotspot'u ya da Wi-Fi'ı aç. QR kod birkaç saniyede burada belirir.</p>
          )}
        </section>
      )}

      <section className="yolcular">
        <h2>
          Yolcular <span className="sayi">{g.oyuncular.length}</span>
        </h2>
        <div className="yolcu-listesi">
          {g.oyuncular.map((o) => (
            <OyuncuRozeti key={o.id} o={o} ben={o.id === g.ben.id} ek={o.host ? <span className="tac" aria-label="oda sahibi">👑</span> : undefined} />
          ))}
        </div>
        {eksik > 0 && <p className="not">{eksik} yolcu daha lazım. Yoksa bot ekle.</p>}
      </section>

      {host ? (
        <section className="kontrol">
          <div className="ayar-sira">
            <span>Durak sayısı</span>
            <div className="adim">
              <button aria-label="Durağı azalt" disabled={g.ayarlar.turSayisi <= EN_AZ_TUR} onClick={emit(() => soket.emit("oda:ayar", { turSayisi: g.ayarlar.turSayisi - 1 }))}>−</button>
              <strong>{g.ayarlar.turSayisi}</strong>
              <button aria-label="Durağı artır" disabled={g.ayarlar.turSayisi >= EN_COK_TUR} onClick={emit(() => soket.emit("oda:ayar", { turSayisi: g.ayarlar.turSayisi + 1 }))}>+</button>
            </div>
          </div>
          <div className="ayar-sira">
            <span>Bot</span>
            <div className="adim">
              <button aria-label="Bot çıkar" disabled={botlar === 0} onClick={emit(() => soket.emit("oda:botCikar"))}>−</button>
              <strong>{botlar}</strong>
              <button aria-label="Bot ekle" onClick={emit(() => soket.emit("oda:botEkle"))}>+</button>
            </div>
          </div>
          <button
            className="dugme ana genis buyuk"
            disabled={eksik > 0}
            onClick={() =>
              soket.emit("oyun:baslat", (y) => {
                if (!y.tamam) {
                  ses.hata();
                  setMesaj(y.hata);
                }
              })
            }
          >
            Yola çık
          </button>
        </section>
      ) : (
        <p className="bekleme">Oda sahibi yola çıkınca başlıyoruz. Bu el {g.ayarlar.turSayisi} durak.</p>
      )}

      {mesaj && <p className="not">{mesaj}</p>}

      <button
        className="dugme sade"
        onClick={() => {
          odadanAyril();
          cikis();
        }}
      >
        Odadan in
      </button>
    </div>
  );
}

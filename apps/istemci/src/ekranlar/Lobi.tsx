import { EN_AZ_OYUNCU, type OdaGorunumu } from "@yol/protokol";
import { useState } from "react";
import { odadanAyril, soket } from "../baglanti";
import { QrKod } from "../bilesenler/QrKod";
import { webAdresi } from "../sunucu-adresi";
import { useYerelOda } from "../yerel-durum";

export function Lobi({ g, cikis }: { g: OdaGorunumu; cikis: () => void }) {
  const [hata, setHata] = useState<string>();
  const host = g.ben.host;
  const yeterli = g.oyuncular.length >= EN_AZ_OYUNCU;
  const yerel = useYerelOda();
  const yerelAdresler = yerel ? yerel.adresler.map((a) => `${a}:${yerel.port}`) : [];
  const baglanti = yerel
    ? yerelAdresler[0] && `http://${yerelAdresler[0]}/?oda=${g.kod}`
    : `${webAdresi()}/?oda=${g.kod}`;

  const paylas = async () => {
    if (!baglanti) return;
    const metin = `Yol Hikâyesi'ne gel! Oda kodu: ${g.kod}`;
    if (navigator.share) {
      await navigator.share({ title: "Yol Hikâyesi", text: metin, url: baglanti }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(`${metin}\n${baglanti}`).catch(() => {});
      setHata("Bağlantı kopyalandı");
    }
  };

  return (
    <div className="lobi">
      <section className="kart oda-kodu">
        <span className="etiket">Oda kodu</span>
        <strong className="kod">{g.kod}</strong>
        {yerel ? (
          baglanti ? (
            <>
              <QrKod metin={baglanti} />
              <p className="ipucu">
                Arkadaşların önce bu telefonun hotspot'una (ya da aynı Wi-Fi'a) bağlansın, sonra QR kodu kamerayla okutsun.
                Uygulama gerekmez, tarayıcı yeter.
              </p>
              <p className="ipucu">Adres: <strong>{yerelAdresler.join("  ·  ")}</strong></p>
              <p className="ipucu">Oyun boyunca bu ekranı açık tut; uygulamayı kapatırsan oda kapanır.</p>
            </>
          ) : (
            <p className="ipucu">
              Telefonun bir ağa bağlı değil. Hotspot'u ya da Wi-Fi'ı aç; adres ve QR kod birkaç saniye içinde burada görünür.
            </p>
          )
        ) : (
          <>
            <button className="dugme ikincil" onClick={() => void paylas()}>Bağlantıyı paylaş</button>
            <p className="ipucu">Uygulaması olmayanlar tarayıcıdan katılabilir: {webAdresi().replace(/^https?:\/\//, "")}</p>
          </>
        )}
      </section>

      <section className="kart">
        <h2>Oyuncular ({g.oyuncular.length})</h2>
        <ul className="oyuncu-listesi">
          {g.oyuncular.map((o) => (
            <li key={o.id} className={o.bagli ? "" : "soluk"}>
              <span>{o.bot ? "🤖" : o.host ? "👑" : "🙂"}</span>
              <span className="ad">{o.ad}{o.id === g.ben.id ? " (sen)" : ""}</span>
              {!o.bagli && <span className="rozet">bağlantı yok</span>}
            </li>
          ))}
        </ul>
        {!yeterli && <p className="ipucu">Başlamak için en az {EN_AZ_OYUNCU} oyuncu gerekiyor. Oda sahibi bot ekleyebilir.</p>}
      </section>

      {host ? (
        <section className="kart">
          <h2>Ayarlar</h2>
          <div className="satir">
            <span>Tur sayısı</span>
            <div className="adim">
              <button aria-label="Turu azalt" onClick={() => soket.emit("oda:ayar", { turSayisi: g.ayarlar.turSayisi - 1 })}>−</button>
              <strong>{g.ayarlar.turSayisi}</strong>
              <button aria-label="Turu artır" onClick={() => soket.emit("oda:ayar", { turSayisi: g.ayarlar.turSayisi + 1 })}>+</button>
            </div>
          </div>
          <div className="satir">
            <span>Botlar</span>
            <div className="adim">
              <button aria-label="Bot çıkar" onClick={() => soket.emit("oda:botCikar")}>−</button>
              <strong>{g.oyuncular.filter((o) => o.bot).length}</strong>
              <button aria-label="Bot ekle" onClick={() => soket.emit("oda:botEkle")}>+</button>
            </div>
          </div>
          <button
            className="dugme buyuk"
            disabled={!yeterli}
            onClick={() => soket.emit("oyun:baslat", (y) => !y.tamam && setHata(y.hata))}
          >
            Oyunu başlat
          </button>
        </section>
      ) : (
        <p className="bekleme">Oda sahibinin oyunu başlatması bekleniyor… ({g.ayarlar.turSayisi} tur)</p>
      )}

      {hata && <p className="ipucu">{hata}</p>}

      <button
        className="dugme metin"
        onClick={() => {
          odadanAyril();
          cikis();
        }}
      >
        Odadan ayrıl
      </button>
    </div>
  );
}

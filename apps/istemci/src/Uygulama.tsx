import type { OdaGorunumu } from "@yol/protokol";
import { useEffect, useRef, useState } from "react";
import { soket, useOda } from "./baglanti";
import { Ayarlar } from "./bilesenler/Ayarlar";
import { Sayac, SureSeridi } from "./bilesenler/Sayac";
import { Tabela } from "./bilesenler/Tabela";
import { Final } from "./ekranlar/Final";
import { Giris } from "./ekranlar/Giris";
import { Kadro } from "./ekranlar/Kadro";
import { Lobi } from "./ekranlar/Lobi";
import { Oyla } from "./ekranlar/Oyla";
import { Sonuc } from "./ekranlar/Sonuc";
import { Yaz } from "./ekranlar/Yaz";
import { ses, sesiUyandir } from "./ses";
import { sunucuAdresi, UYGULAMA_ICINDE } from "./sunucu-adresi";

function tabelaYazisi(g?: OdaGorunumu): string {
  if (!g) return "Yol Hikâyesi";
  if (g.faz === "lobi") return `Oda ${g.kod}`;
  if (g.faz === "kadro") return "Kadro belli oldu";
  if (g.faz === "final") return "Son durak";
  return g.tur?.durak ?? "";
}

/** Faz değişimlerinde ses çalar. */
function useFazSesleri(g?: OdaGorunumu) {
  const onceki = useRef<string | undefined>(undefined);
  const oyuncuSayisi = useRef(0);
  useEffect(() => {
    if (!g) return;
    const anahtar = `${g.faz}:${g.tur?.no ?? 0}`;
    if (onceki.current !== undefined && onceki.current !== anahtar) {
      if (g.faz === "kadro") ses.korna();
      else if (g.faz === "sonuc" || g.faz === "final") ses.acilis();
      else if (g.faz === "yaz" || g.faz === "oyla") ses.tik();
    }
    onceki.current = anahtar;
    if (g.faz === "lobi" && g.oyuncular.length > oyuncuSayisi.current && oyuncuSayisi.current > 0) ses.geldi();
    oyuncuSayisi.current = g.oyuncular.length;
  }, [g]);
}

export function Uygulama() {
  const oda = useOda();
  const { gorunum: g, alinma } = oda;
  const [ayarAcik, setAyarAcik] = useState(false);
  const [sesAcik, setSesAcik] = useState(localStorage.getItem("yol-ses") !== "kapali");
  useFazSesleri(g);

  useEffect(() => {
    if (!oda.bildirim) return;
    ses.hata();
    const t = setTimeout(oda.bildirimiKapat, 3500);
    return () => clearTimeout(t);
  }, [oda.bildirim, oda.bildirimiKapat]);

  useEffect(() => {
    const uyan = () => sesiUyandir();
    window.addEventListener("pointerdown", uyan, { once: true });
    return () => window.removeEventListener("pointerdown", uyan);
  }, []);

  const sesDegistir = () => {
    const yeni = !sesAcik;
    localStorage.setItem("yol-ses", yeni ? "acik" : "kapali");
    setSesAcik(yeni);
    if (yeni) ses.tik();
  };

  const oyunda = g && ["yaz", "oyla", "sonuc"].includes(g.faz);
  let ekran;
  if (!g) ekran = <Giris />;
  else if (g.faz === "lobi") ekran = <Lobi g={g} cikis={oda.sifirla} />;
  else if (g.faz === "kadro") ekran = <Kadro g={g} />;
  else if (g.faz === "yaz") ekran = <Yaz key={`y${g.tur?.no}`} g={g} />;
  else if (g.faz === "oyla") ekran = <Oyla key={`o${g.tur?.no}`} g={g} />;
  else if (g.faz === "sonuc") ekran = <Sonuc key={`s${g.tur?.no}`} g={g} />;
  else ekran = <Final g={g} cikis={oda.sifirla} />;

  return (
    <div className={`uygulama faz-${g?.faz ?? "giris"}`}>
      <Tabela
        sag={oyunda || g?.faz === "kadro" ? <Sayac kalanMs={g.kalanMs} alinma={alinma} sesli={g.faz !== "sonuc"} /> : undefined}
        alt={
          <>
            <span className="tabela-bilgi">
              {oyunda && g.tur ? (
                <>
                  Durak {g.tur.no}/{g.tur.toplam}
                  {g.tur.ikiKat && <span className="iki-kat"> · iki kat puan</span>}
                </>
              ) : g?.faz === "lobi" ? (
                `${g.oyuncular.length} yolcu`
              ) : null}
            </span>
            <span className="ust-dugmeler">
              <button className="kucuk-dugme" aria-label={sesAcik ? "Sesi kapat" : "Sesi aç"} onClick={sesDegistir}>
                {sesAcik ? "🔊" : "🔇"}
              </button>
              <button className="kucuk-dugme" aria-label="Ayarlar" onClick={() => setAyarAcik((x) => !x)}>⚙️</button>
            </span>
          </>
        }
      >
        <span key={tabelaYazisi(g)} className="tabela-metin">{tabelaYazisi(g)}</span>
      </Tabela>
      {oyunda && <SureSeridi kalanMs={g.kalanMs} sureMs={g.sureMs} alinma={alinma} />}
      {ayarAcik && <Ayarlar kapat={() => setAyarAcik(false)} />}
      {!oda.bagli && soket.tasimaVar && (
        <div className="serit uyari" role="status">
          {g ? "Bağlantı koptu, yeniden bağlanıyorum" : `Sunucu aranıyor ${UYGULAMA_ICINDE ? sunucuAdresi() ?? "" : ""}`}
        </div>
      )}
      {oda.bildirim && (
        <div className="serit bilgi" role="alert" onClick={oda.bildirimiKapat}>
          {oda.bildirim}
        </div>
      )}
      <main className="sahne">{ekran}</main>
    </div>
  );
}

import type { OdaGorunumu } from "@yol/protokol";
import { useEffect, useRef, useState } from "react";
import { odadanAyril, soket, useOda } from "./baglanti";
import { Ayarlar } from "./bilesenler/Ayarlar";
import { Sayac, SureSeridi } from "./bilesenler/Sayac";
import { Anons } from "./ekranlar/Anons";
import { Final } from "./ekranlar/Final";
import { Giris } from "./ekranlar/Giris";
import { Secim, Sonuc } from "./ekranlar/Hikaye";
import { Lobi } from "./ekranlar/Lobi";
import { Mirildan, SarkiAcilis, Sira } from "./ekranlar/Sarki";
import { profilGonder } from "./profil";
import { ses, sesiUyandir } from "./ses";
import { sunucuAdresi, UYGULAMA_ICINDE } from "./sunucu-adresi";

/** Oyun sürerken ekranın kararmasını engeller (tarayıcı izin verirse). */
function useEkranAcik(acik: boolean) {
  useEffect(() => {
    if (!acik || !("wakeLock" in navigator)) return;
    let kilit: WakeLockSentinel | undefined;
    let iptal = false;
    const iste = () => {
      if (document.visibilityState !== "visible") return;
      void navigator.wakeLock
        .request("screen")
        .then((k) => {
          if (iptal) void k.release();
          else kilit = k;
        })
        .catch(() => {});
    };
    iste();
    document.addEventListener("visibilitychange", iste);
    return () => {
      iptal = true;
      document.removeEventListener("visibilitychange", iste);
      void kilit?.release();
    };
  }, [acik]);
}

/** Lobide yeni gelen için kısa ses. Fazların kendi sesleri ekranlarında. */
function useGelenSesi(g?: OdaGorunumu) {
  const sayi = useRef(0);
  useEffect(() => {
    if (!g) return;
    if (g.faz === "lobi" && g.oyuncular.length > sayi.current && sayi.current > 0) ses.geldi();
    sayi.current = g.oyuncular.length;
  }, [g]);
}

function ustYazi(g?: OdaGorunumu): string {
  if (!g) return "";
  if (g.faz === "lobi") return "Lobi";
  if (g.faz === "final") return g.ayarlar.mod === "hikaye" ? "Yolculuk bitti" : "Şarkı Savaşı bitti";
  if (g.ayarlar.mod === "hikaye") {
    const s = g.hikaye?.sahne;
    return s ? `Yol Hikâyesi, sahne ${s.no}/${s.toplam}` : "Yol Hikâyesi";
  }
  if (!g.el) return "";
  return `Şarkı Savaşı, el ${g.el.no}/${g.el.toplam}`;
}

export function Uygulama() {
  const oda = useOda();
  const { gorunum: g, alinma } = oda;
  const [ayarAcik, setAyarAcik] = useState(false);
  const [sesAcik, setSesAcik] = useState(localStorage.getItem("yol-ses") !== "kapali");
  useGelenSesi(g);
  // Odaya her girişte (ve bağlantı yenilenince) kişilik testinin cevapları gider.
  const kod = g?.kod;
  const bagli = oda.bagli;
  useEffect(() => {
    if (kod && bagli) profilGonder();
  }, [kod, bagli]);
  useEkranAcik(!!g && g.faz !== "lobi");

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
    if (yeni) ses.onay();
  };

  const cik = () => {
    odadanAyril();
    oda.sifirla();
  };

  const sureli = g && !["lobi", "final", "anons"].includes(g.faz) && !(g.faz === "acilis" && g.ayarlar.mod === "sarki");
  const elAnahtari = `${g?.el?.no ?? 0}-${g?.hikaye?.sahne?.no ?? 0}`;
  let ekran;
  if (!g) ekran = <Giris />;
  else if (g.faz === "lobi") ekran = <Lobi g={g} cikis={oda.sifirla} />;
  else if (g.faz === "anons") ekran = <Anons key={`a${elAnahtari}`} g={g} />;
  else if (g.faz === "secim") ekran = <Secim key={`h${elAnahtari}`} g={g} />;
  else if (g.faz === "sonuc") ekran = <Sonuc key={`hs${elAnahtari}`} g={g} />;
  else if (g.faz === "acilis") ekran = <SarkiAcilis key={`s${elAnahtari}`} g={g} />;
  else if (g.faz === "sira" || g.faz === "hakem") ekran = <Sira key={`r${elAnahtari}`} g={g} />;
  else if (g.faz === "mirildan") ekran = <Mirildan key={`m${elAnahtari}`} g={g} />;
  else ekran = <Final g={g} cikis={cik} />;

  return (
    <div className={`uygulama faz-${g?.faz ?? "giris"} mod-${g?.ayarlar.mod ?? "yok"} ${g && g.ayarlar.grupSayisi > 1 ? "cok-grup" : "tek-grup"}`}>
      <header className="ust">
        <span className="ust-yazi">
          {ustYazi(g)}
          {g?.el?.ikiKat && g.ayarlar.mod === "sarki" && g.faz !== "final" && <span className="iki-kat">iki kat</span>}
        </span>
        <span className="ust-sag">
          {sureli && <Sayac kalanMs={g.kalanMs} alinma={alinma} />}
          <button className="kucuk-dugme" aria-label={sesAcik ? "Sesi kapat" : "Sesi aç"} onClick={sesDegistir}>
            {sesAcik ? "Ses açık" : "Ses kapalı"}
          </button>
          <button className="kucuk-dugme" aria-label="Ayarlar" aria-expanded={ayarAcik} onClick={() => setAyarAcik((x) => !x)}>
            Ayarlar
          </button>
        </span>
        {sureli && <SureSeridi kalanMs={g.kalanMs} sureMs={g.sureMs} alinma={alinma} />}
      </header>
      {ayarAcik && (
        <Ayarlar
          kapat={() => setAyarAcik(false)}
          cikis={
            g
              ? () => {
                  setAyarAcik(false);
                  cik();
                }
              : undefined
          }
        />
      )}
      {!oda.bagli && soket.tasimaVar && (
        <div className="serit uyari" role="status">
          {g ? "Bağlantı koptu, yeniden bağlanıyorum" : `Sunucu aranıyor ${UYGULAMA_ICINDE ? (sunucuAdresi() ?? "") : ""}`}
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

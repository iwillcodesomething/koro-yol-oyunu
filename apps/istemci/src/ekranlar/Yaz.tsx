import { CEVAP_UZUNLUGU, type OdaGorunumu } from "@yol/protokol";
import { useRef, useState } from "react";
import { soket } from "../baglanti";
import { Bekleyenler } from "../bilesenler/Oyuncu";
import { ses } from "../ses";
import { GecDugmesi, Soru, TUR_ADI } from "./ortak";

export function Yaz({ g }: { g: OdaGorunumu }) {
  const tur = g.tur!;
  const [metin, setMetin] = useState("");
  const [duzenle, setDuzenle] = useState(false);
  const [gonderiyor, setGonderiyor] = useState(false);
  const girdi = useRef<HTMLTextAreaElement>(null);
  const gonderildi = Boolean(tur.benimCevabim) && !duzenle;

  const gonder = () => {
    const m = metin.trim();
    if (!m || gonderiyor) return;
    setGonderiyor(true);
    soket.emit("oyun:cevap", { metin: m }, (y) => {
      setGonderiyor(false);
      if (y.tamam) {
        ses.gonder();
        setDuzenle(false);
      } else ses.hata();
    });
  };

  return (
    <div className="yaz">
      <p className="tur-adi">{TUR_ADI[tur.tur]}</p>
      <section className="bilet soru-bileti">
        <Soru metin={tur.soru} dolgu={gonderildi ? tur.benimCevabim : metin.trim()} />
      </section>

      {gonderildi ? (
        <section className="gonderildi">
          <p className="damga-yazi">Gönderildi</p>
          <button
            className="dugme sade"
            onClick={() => {
              setMetin(tur.benimCevabim ?? "");
              setDuzenle(true);
              setTimeout(() => girdi.current?.focus(), 0);
            }}
          >
            Değiştir
          </button>
        </section>
      ) : (
        <form
          className="cevap-formu"
          onSubmit={(e) => {
            e.preventDefault();
            gonder();
          }}
        >
          <textarea
            ref={girdi}
            autoFocus
            rows={2}
            value={metin}
            maxLength={CEVAP_UZUNLUGU}
            enterKeyHint="send"
            placeholder={tur.tur === "doldur" ? "Boşluğa ne gelsin?" : "Cevabın, kimse bilmesin"}
            aria-label="Cevabın"
            onChange={(e) => setMetin(e.target.value.replace(/\n/g, ""))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                gonder();
              }
            }}
          />
          <div className="cevap-alt">
            <span className={`kalan ${metin.length > CEVAP_UZUNLUGU - 8 ? "az" : ""}`}>{CEVAP_UZUNLUGU - metin.length}</span>
            <button className="dugme ana" disabled={!metin.trim() || gonderiyor}>Gönder</button>
          </div>
        </form>
      )}

      <Bekleyenler oyuncular={g.oyuncular.filter((o) => o.bagli || o.bot)} />
      <GecDugmesi g={g} yazi="Süreyi bitir" />
    </div>
  );
}

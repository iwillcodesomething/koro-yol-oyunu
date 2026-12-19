/**
 * Koronun gönderme defteri: grubun bildiği sözler, huylar, anılar ve lakaplar.
 * Defter oda sahibinin telefonunda kalır ve oyunlar arasında birikir; oyun bunları sahnelere adlarla işler.
 * Herkes kendi yazdığını ve kendisi hakkında yazılanı görür, kaldırabilir. Oda sahibi bütün defteri görür.
 */
import type { DefterOgesi, GondermeTuru, OdaGorunumu } from "@yol/protokol";
import { useState } from "react";
import { soket } from "../baglanti";
import { ses } from "../ses";

const TURLER: Record<GondermeTuru, { ad: string; ornek: string; kisi?: string; kisiSart?: boolean }> = {
  soz: { ad: "Söz", ornek: "Hadi kızılcık tınlatalım", kisi: "Kim der? (boşsa herkes)" },
  huy: { ad: "Huy", ornek: "Faruk, Ada'nın her mesajına emoji yapıştırır" },
  ani: { ad: "Anı", ornek: "Geçen yıl otobüs yanlış şehre gitti" },
  lakap: { ad: "Lakap", ornek: "Emoji Bakanı", kisi: "Kimin lakabı?", kisiSart: true },
};

function Oge({ o, sil }: { o: DefterOgesi; sil: (id: string) => void }) {
  return (
    <li className="defter-oge">
      <span className="defter-tur">{TURLER[o.tur].ad}</span>
      <span className="defter-metin">
        {o.tur === "soz" ? `"${o.metin}"` : o.metin}
        {o.kisi && <em> {o.tur === "lakap" ? `(${o.kisi})` : `der ${o.kisi}`}</em>}
        <small>{o.benim ? "senin yazdığın" : o.hakkimda ? `senin hakkında, yazan ${o.yazan}` : `yazan ${o.yazan}`}</small>
      </span>
      <button className="kucuk-dugme" onClick={() => sil(o.id)}>
        Kaldır
      </button>
    </li>
  );
}

export function Defter({ g, kapat }: { g: OdaGorunumu; kapat: () => void }) {
  const [tur, setTur] = useState<GondermeTuru>("soz");
  const [metin, setMetin] = useState("");
  const [kisi, setKisi] = useState("");
  const [mesaj, setMesaj] = useState<{ metin: string; iyi: boolean }>();
  const [hepsi, setHepsi] = useState<DefterOgesi[]>();
  const [sayfa, setSayfa] = useState(0);
  const t = TURLER[tur];

  const listeyiAl = () =>
    soket.emit("defter:liste", (y) => {
      if (y.tamam) setHepsi(y.ogeler ?? []);
      else setMesaj({ metin: y.hata ?? "Olmadı", iyi: false });
    });

  const ekle = () => {
    setMesaj(undefined);
    soket.emit("defter:ekle", { tur, metin: metin.trim(), ...(kisi.trim() ? { kisi: kisi.trim() } : {}) }, (y) => {
      if (y.tamam) {
        ses.onay();
        setMetin("");
        setKisi("");
        setMesaj({ metin: "Deftere yazıldı.", iyi: true });
        if (hepsi) listeyiAl();
      } else {
        ses.hata();
        setMesaj({ metin: y.hata ?? "Olmadı", iyi: false });
      }
    });
  };

  const sil = (id: string) =>
    soket.emit("defter:sil", { id }, (y) => {
      if (y.tamam) {
        ses.kart();
        setHepsi((h) => h?.filter((x) => x.id !== id));
      } else setMesaj({ metin: y.hata ?? "Olmadı", iyi: false });
    });

  const liste = hepsi ?? g.defter?.ogeler ?? [];
  // Ekran kaymasın: kayıtlar beşerli sayfalarla gezilir.
  const SAYFA = 4;
  const sayfaSayisi = Math.max(1, Math.ceil(liste.length / SAYFA));
  const bu = Math.min(sayfa, sayfaSayisi - 1);
  return (
    <div className="ekran defter-ekrani">
      <header className="test-basi">
        <p className="etiket">
          Koronun defteri <span className="test-no">{g.defter?.toplam ?? 0} kayıt</span>
        </p>
        <p className="aciklama">Grubun bildiği sözler, huylar, anılar. Oyun bunları sahnelere adlarla işler. Defter bu odayı açan telefonda kalır.</p>
      </header>
      <form
        className="defter-form"
        onSubmit={(e) => {
          e.preventDefault();
          ekle();
        }}
      >
        <div className="sekmeler">
          {(Object.keys(TURLER) as GondermeTuru[]).map((x) => (
            <button type="button" key={x} className={x === tur ? "secili" : ""} aria-pressed={x === tur} onClick={() => setTur(x)}>
              {TURLER[x].ad}
            </button>
          ))}
        </div>
        <input className="defter-girdi" value={metin} maxLength={120} placeholder={`Örnek: ${t.ornek}`} aria-label={`${t.ad} yaz`} onChange={(e) => setMetin(e.target.value)} />
        {t.kisi && <input className="defter-girdi" value={kisi} maxLength={24} placeholder={t.kisi} aria-label={t.kisi} onChange={(e) => setKisi(e.target.value)} />}
        <button className="dugme ana" disabled={metin.trim().length < 3 || (t.kisiSart && !kisi.trim())}>
          Deftere yaz
        </button>
        {mesaj && <p className={mesaj.iyi ? "aciklama" : "hata"}>{mesaj.metin}</p>}
      </form>
      <section className="defter-liste">
        <p className="etiket">
          {hepsi ? "Bütün defter" : "Senin yazdıkların ve senin hakkındakiler"}
          {g.ben.host && !hepsi && (g.defter?.toplam ?? 0) > 0 && (
            <button className="kucuk-dugme" onClick={listeyiAl}>
              Hepsini gör
            </button>
          )}
        </p>
        {liste.length ? (
          <>
            <ul>
              {liste.slice(bu * SAYFA, bu * SAYFA + SAYFA).map((o) => (
                <Oge key={o.id} o={o} sil={sil} />
              ))}
            </ul>
            {sayfaSayisi > 1 && (
              <p className="defter-sayfa">
                <button className="kucuk-dugme" disabled={bu === 0} onClick={() => setSayfa(bu - 1)}>
                  Önceki
                </button>
                <span>
                  {bu + 1}/{sayfaSayisi}
                </span>
                <button className="kucuk-dugme" disabled={bu >= sayfaSayisi - 1} onClick={() => setSayfa(bu + 1)}>
                  Sonraki
                </button>
              </p>
            )}
          </>
        ) : (
          <p className="aciklama">Henüz yok. Hakkında yazılan bir şeyi beğenmezsen burada görür, kaldırırsın.</p>
        )}
      </section>
      <footer className="alt">
        <button className="dugme ikincil genis" onClick={kapat}>
          Lobiye dön
        </button>
      </footer>
    </div>
  );
}

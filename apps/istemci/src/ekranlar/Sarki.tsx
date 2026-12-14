import type { OdaGorunumu, SarkiGorunumu } from "@yol/protokol";
import { useEffect, useRef, useState } from "react";
import { soket } from "../baglanti";
import { adBul, adlariBagla, Baslik, GecDugmesi, Sayi, takimAdi } from "../bilesenler/ortak";
import { ses } from "../ses";

/** Takım durumu: kim ayakta, kim yandı, kaç dize. */
function TakimSeridi({ g, s, deger }: { g: OdaGorunumu; s: SarkiGorunumu; deger: (t: number) => number }) {
  return (
    <div className="takim-seridi">
      {Array.from({ length: g.ayarlar.grupSayisi }, (_, t) => {
        const yandi = !s.ayakta.includes(t);
        return (
          <div key={t} className={`takim-kutu g${t} ${yandi ? "yandi" : ""} ${s.sira === t ? "aktif" : ""} ${g.ben.grup === t ? "benim" : ""}`}>
            <span className="takim-ad">{takimAdi(t)}</span>
            <span className="takim-deger">{yandi && s.tur === "kelime" ? "yandı" : <Sayi deger={deger(t)} sure={400} />}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Son olay (geçti, yandı, bildi) kısa bir şerit olarak düşer; ses ve titreşimle. */
function useSonOlay(s?: SarkiGorunumu) {
  const [olay, setOlay] = useState<SarkiGorunumu["sonOlay"]>();
  const son = useRef<number | undefined>(s?.sonOlay?.anahtar);
  useEffect(() => {
    const o = s?.sonOlay;
    if (!o || o.anahtar === son.current) return;
    son.current = o.anahtar;
    setOlay(o);
    if (o.iyi) {
      if (s?.tur === "mirildan") ses.bildi();
      else ses.gecti();
    } else ses.yandi();
    const t = setTimeout(() => setOlay(undefined), 2200);
    return () => clearTimeout(t);
  }, [s?.sonOlay, s?.tur]);
  return olay;
}

function OlaySeridi({ olay }: { olay: SarkiGorunumu["sonOlay"] }) {
  if (!olay) return null;
  return (
    <div key={olay.anahtar} className={`olay-seridi ${olay.iyi ? "iyi" : "kotu"}`} role="status">
      {olay.metin}
    </div>
  );
}

export function Sira({ g }: { g: OdaGorunumu }) {
  const s = g.sarki;
  const olay = useSonOlay(s);
  const sizde = s?.sira === g.ben.grup;
  const oncekiSira = useRef<string | undefined>(undefined);
  useEffect(() => {
    const anahtar = `${g.faz}:${s?.sira}:${s?.dongu}`;
    if (g.faz === "sira" && sizde && oncekiSira.current !== anahtar) ses.sira();
    oncekiSira.current = anahtar;
  }, [g.faz, s?.sira, s?.dongu, sizde]);
  if (!s || s.sira === undefined) return null;
  const takim = takimAdi(s.sira);

  let govde;
  if (g.faz === "sira" && sizde) {
    govde = (
      <div className="sira-sizde">
        <p className="sira-buyuk">Sıra sizde</p>
        <p className="sira-aciklama">İçinde bu kelime geçen bir şarkıdan bir dize söyleyin. Hep beraber.</p>
        <button
          className="dugme dev"
          onClick={() => {
            ses.onay();
            soket.emit("oyun:soyledik");
          }}
        >
          Söyledik
        </button>
      </div>
    );
  } else if (g.faz === "sira") {
    govde = (
      <div className="sira-bekle">
        <p className="sira-buyuk">Sıra {takim.toLocaleLowerCase("tr-TR")}da</p>
        <p className="sira-aciklama">Dinleyin. Söyleyince hakem sizsiniz. Bir sonraki dizeyi şimdiden düşünün.</p>
      </div>
    );
  } else if (s.hakemim) {
    govde = (
      <div className="hakem">
        <p className="sira-buyuk">{takim} söyledi</p>
        <p className="sira-aciklama">Kelime geçti mi, şarkı gerçek mi?</p>
        <div className="hakem-dugmeler">
          {(["evet", "hayir"] as const).map((oy) => (
            <button
              key={oy}
              className={`hakem-dugme ${oy} ${s.hakemOyum === oy ? "secili" : ""}`}
              disabled={s.hakemOyum !== undefined}
              onClick={() => {
                ses.damga();
                soket.emit("oyun:hakem", { oy });
              }}
            >
              <span aria-hidden>{oy === "evet" ? "✓" : "✗"}</span>
              {oy === "evet" ? "Sayılır" : "Sayılmaz"}
            </button>
          ))}
        </div>
      </div>
    );
  } else {
    govde = (
      <div className="sira-bekle">
        <p className="sira-buyuk">Hakemler karar veriyor</p>
        {s.hakem && (
          <p className="hakem-sayim">
            <span className="evet">✓ {s.hakem.evet}</span>
            <span className="hayir">✗ {s.hakem.hayir}</span>
            <span className="toplam">/ {s.hakem.toplam}</span>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`ekran sira-ekrani g${s.sira} ${g.faz} ${sizde ? "sizde" : ""}`}>
      <div className="kelime-karti">
        <span>Kelime</span>
        <strong>{s.kelime}</strong>
      </div>
      <TakimSeridi g={g} s={s} deger={(t) => s.dizeler[t] ?? 0} />
      {govde}
      <p className="dongu">Tur {Math.min(s.dongu, 3)}/3</p>
      <OlaySeridi olay={olay} />
      <GecDugmesi g={g} yazi={g.faz === "sira" ? "Süre doldu say" : "Hakemi bekleme"} />
    </div>
  );
}

export function Mirildan({ g }: { g: OdaGorunumu }) {
  const s = g.sarki;
  const olay = useSonOlay(s);
  if (!s) return null;
  const ben = s.mirildanan === g.ben.id;
  const kim = s.mirildanan ? adBul(g, s.mirildanan) : "Biri";
  return (
    <div className={`ekran mirildan-ekrani g${g.ben.grup}`}>
      {ben && s.sarki ? (
        <>
          <div className="sarki-karti" key={`${s.sarki.ad}/${s.sarki.sanatci}`}>
            <span className="sarki-etiket">Bunu mırıldan</span>
            <strong>{s.sarki.ad}</strong>
            <span className="sarki-sanatci">{s.sarki.sanatci}</span>
          </div>
          <p className="not orta">Söz yok, sadece hımm. Takımın bilince bas.</p>
          <div className="mirildan-dugmeler">
            <button
              className="dugme ana buyuk"
              onClick={() => {
                soket.emit("oyun:bildi", { bildi: true });
              }}
            >
              Bildiler
            </button>
            <button
              className="dugme ikincil buyuk"
              onClick={() => {
                ses.tik();
                soket.emit("oyun:bildi", { bildi: false });
              }}
            >
              Pas
            </button>
          </div>
        </>
      ) : (
        <Baslik ust={takimAdi(g.ben.grup)} alt="Şarkıyı bilen sesli söylesin.">
          {kim} mırıldanıyor
        </Baslik>
      )}
      <TakimSeridi g={g} s={s} deger={(t) => s.bilinen[t] ?? 0} />
      <OlaySeridi olay={olay} />
      <GecDugmesi g={g} yazi="Mırıldanmayı bitir" />
    </div>
  );
}

export function SarkiAcilis({ g }: { g: OdaGorunumu }) {
  const s = g.sarki;
  const kazananlar = s?.kazananlar ?? [];
  const biz = kazananlar.includes(g.ben.grup);
  useEffect(() => {
    if (biz) ses.acilis();
    else ses.el();
  }, [biz]);
  if (!s) return null;
  const tekKazanan = kazananlar.length === 1 ? kazananlar[0] : undefined;
  return (
    <div className={`ekran sarki-acilis ${tekKazanan !== undefined ? `g${tekKazanan}` : "berabere"}`}>
      <p className="acilis-ust">{s.tur === "kelime" ? `“${s.kelime}” bitti` : "Mırıldan bitti"}</p>
      <h1 className="kazanan-yazi">
        {kazananlar.length === 0 ? "Kimse alamadı" : `${adlariBagla(kazananlar.map(takimAdi))} ${kazananlar.length > 1 ? "paylaştı" : "kazandı"}`}
      </h1>
      {biz && <p className="biz-kazandik">Siz de varsınız</p>}
      <div className="takim-puanlari">
        {g.takimPuanlari.map((p, t) => (
          <div key={t} className={`takim-puan g${t}`}>
            <span>{takimAdi(t)}</span>
            <Sayi deger={p} />
          </div>
        ))}
      </div>
      <GecDugmesi g={g} yazi="Sonraki el" />
    </div>
  );
}

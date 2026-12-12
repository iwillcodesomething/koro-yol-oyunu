import type { HainGorunumu, HainMasaSonucu, OdaGorunumu } from "@yol/protokol";
import { useEffect, useState } from "react";
import { soket } from "../baglanti";
import { Bekleyenler } from "../bilesenler/Oyuncu";
import { adBul, adlariBagla, Baslik, GecDugmesi, oyuncuBul, Sayi } from "../bilesenler/ortak";
import { ses } from "../ses";

/** Gizli kart: basılı tutunca açılır, bırakınca kapanır. Yanındakiler göremesin diye. */
function GizliKart({ h, kucuk, acildi }: { h: HainGorunumu; kucuk?: boolean; acildi?: () => void }) {
  const [acik, setAcik] = useState(false);
  const ac = () => {
    if (!acik) ses.kart();
    setAcik(true);
    acildi?.();
  };
  const kapa = () => setAcik(false);
  const hain = h.rol === "hain";
  return (
    <button
      className={`gizli-kart ${acik ? "acik" : ""} ${hain ? "hain" : "koylu"} ${kucuk ? "kucuk" : ""}`}
      aria-label={acik ? "Kartın açık" : "Kartına bakmak için basılı tut"}
      onPointerDown={ac}
      onPointerUp={kapa}
      onPointerLeave={kapa}
      onPointerCancel={kapa}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && ac()}
      onKeyUp={kapa}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="kart-yuz arka" aria-hidden={acik}>
        <span className="kart-desen" aria-hidden>
          ?
        </span>
        <span className="kart-ipucu">{kucuk ? "Basılı tut, bak" : "Basılı tut, kartına bak"}</span>
      </span>
      <span className="kart-yuz on" aria-hidden={!acik}>
        <span className="kart-kategori">{h.kategori}</span>
        {hain ? (
          <>
            <span className="kart-hain" aria-hidden>
              🕵️
            </span>
            <span className="kart-kelime">Hainsin</span>
            {!kucuk && <span className="kart-not">Kelimeyi bilmiyorsun. Kategoriye bakıp çaktırmadan ipucu uydur.</span>}
          </>
        ) : (
          <>
            <span className="kart-kelime">{h.kelime}</span>
            {!kucuk && <span className="kart-not">Kelimeyi söyleme. Haine belli etmeden ima et.</span>}
          </>
        )}
      </span>
    </button>
  );
}

function masadakiler(g: OdaGorunumu, h: HainGorunumu) {
  return h.sira.map((id) => oyuncuBul(g, id)).filter((o) => o !== undefined);
}

function Izleyici() {
  return <Baslik alt="Bu el bitince sen de oyuna giriyorsun.">Bu eli izliyorsun</Baslik>;
}

export function Kart({ g }: { g: OdaGorunumu }) {
  const h = g.hain;
  const [gordu, setGordu] = useState(false);
  const ben = g.oyuncular.find((o) => o.id === g.ben.id);
  if (!h || h.rol === "izleyici") return <Izleyici />;
  return (
    <div className="kart-ekrani">
      <GizliKart h={h} acildi={() => setGordu(true)} />
      {h.hainSayisi > 1 && <p className="not orta">Bu masada {h.hainSayisi} hain var.</p>}
      <button
        className="dugme ana genis buyuk"
        disabled={!gordu || ben?.tamam}
        onClick={() => {
          ses.onay();
          soket.emit("oyun:hazir");
        }}
      >
        {ben?.tamam ? "Herkesi bekliyoruz" : "Gördüm"}
      </button>
      <Bekleyenler oyuncular={masadakiler(g, h)} />
      <GecDugmesi g={g} />
    </div>
  );
}

export function Ipucu({ g }: { g: OdaGorunumu }) {
  const h = g.hain;
  const ben = g.oyuncular.find((o) => o.id === g.ben.id);
  if (!h || h.rol === "izleyici") return <Izleyici />;
  const uyeler = masadakiler(g, h);
  return (
    <div className="ipucu-ekrani">
      <Baslik alt="Tek kelime ya da kısa bir laf. Bir tur dönün, emin değilseniz bir tur daha.">Sırayla ipucu verin</Baslik>
      <ol className="soz-sirasi">
        {uyeler.map((o, i) => (
          <li key={o.id} className={`${o.id === g.ben.id ? "ben" : ""} ${i === 0 ? "ilk" : ""}`}>
            <span className="sira-no">{i + 1}</span>
            <span className="sira-emoji" aria-hidden>
              {o.emoji}
            </span>
            <span className="sira-ad">{o.ad}</span>
            {i === 0 && <span className="sira-etiket">başlıyor</span>}
            {o.tamam && <span className="sira-tamam" aria-label="hazır">✓</span>}
          </li>
        ))}
      </ol>
      <GizliKart h={h} kucuk />
      <button
        className="dugme ana genis buyuk"
        disabled={ben?.tamam}
        onClick={() => {
          ses.onay();
          soket.emit("oyun:hazir");
        }}
      >
        {ben?.tamam ? "Oylamayı bekliyoruz" : "Oylamaya hazırım"}
      </button>
      <GecDugmesi g={g} yazi="Oylamaya geç" />
    </div>
  );
}

export function Oy({ g }: { g: OdaGorunumu }) {
  const h = g.hain;
  const [hata, setHata] = useState<string>();
  if (!h || h.rol === "izleyici") return <Izleyici />;
  const uyeler = masadakiler(g, h);
  const adaylar = uyeler.filter((o) => o.id !== g.ben.id);
  return (
    <div className="oy-ekrani">
      <Baslik alt={h.rol === "hain" ? "Sen de oy ver, çaktırma." : h.hainSayisi > 1 ? `${h.hainSayisi} hain var, birini seç.` : undefined}>
        Hain kim?
      </Baslik>
      <div className="aday-izgara">
        {adaylar.map((o) => {
          const secili = h.benimOyum === o.id;
          return (
            <button
              key={o.id}
              className={`aday ${secili ? "secili" : ""}`}
              aria-pressed={secili}
              onClick={() => {
                if (secili) return;
                soket.emit("oyun:oy", { secim: o.id }, (y) => {
                  if (y.tamam) {
                    ses.damga();
                    setHata(undefined);
                  } else {
                    ses.hata();
                    setHata(y.hata);
                  }
                });
              }}
            >
              <span className="aday-emoji" aria-hidden>
                {o.emoji}
              </span>
              <span className="aday-ad">{o.ad}</span>
              {secili && <span className="muhur">Seçtin</span>}
            </button>
          );
        })}
      </div>
      {hata && <p className="hata">{hata}</p>}
      <Bekleyenler oyuncular={uyeler} />
      <GecDugmesi g={g} yazi="Oyları say" />
    </div>
  );
}

export function Tahmin({ g }: { g: OdaGorunumu }) {
  const h = g.hain;
  if (!h || h.rol === "izleyici") return <Izleyici />;
  if (h.tahminEdiyor) {
    return (
      <div className="tahmin-ekrani hain-tahmin">
        <Baslik ust="Yakalandın" alt="Bilirsen puanı yine kaparsın.">
          Kelime neydi?
        </Baslik>
        <div className="tahmin-secenekleri">
          {h.tahminSecenekleri?.map((k) => (
            <button
              key={k}
              className={`secenek ${h.benimTahminim === k ? "secili" : ""}`}
              disabled={h.benimTahminim !== undefined}
              onClick={() =>
                soket.emit("oyun:tahmin", { kelime: k }, (y) => {
                  if (y.tamam) ses.damga();
                  else ses.hata();
                })
              }
            >
              {k}
            </button>
          ))}
        </div>
        {h.benimTahminim && <p className="not orta">Tahminin alındı. Bakalım.</p>}
      </div>
    );
  }
  return (
    <div className="tahmin-ekrani bekle">
      <p className="nabiz" aria-hidden>
        🕵️
      </p>
      <Baslik alt="Yakalanan hain kelimeyi tahmin ediyor. Bilirse puanı o kapar.">Son şans</Baslik>
      <GecDugmesi g={g} yazi="Tahmini bekleme" />
    </div>
  );
}

function MasaSonucu({ g, s, buyuk }: { g: OdaGorunumu; s: HainMasaSonucu; buyuk?: boolean }) {
  const kacan = s.hainler.filter((x) => !s.yakalananlar.includes(x));
  const hepsiYakalandi = kacan.length === 0;
  if (!buyuk) {
    return (
      <li className={`masa-ozet ${hepsiYakalandi ? "iyi" : "kotu"}`}>
        <b>{adlariBagla(s.hainler.map((x) => adBul(g, x)))}</b> {hepsiYakalandi ? "yakalandı" : "kaçtı"}. Kelime: {s.kelime}
      </li>
    );
  }
  return (
    <div className={`acilis-karti ${hepsiYakalandi ? "iyi" : "kotu"}`}>
      <p className="acilis-ust">{s.hainler.length > 1 ? "Hainler" : "Hain"}</p>
      <div className="acilis-hainler">
        {s.hainler.map((x) => {
          const o = oyuncuBul(g, x);
          const yakalandi = s.yakalananlar.includes(x);
          const t = s.tahminler[x];
          return (
            <div key={x} className={`acilis-hain ${yakalandi ? "yakalandi" : "kacti"}`}>
              <span className="acilis-emoji" aria-hidden>
                {o?.emoji}
              </span>
              <span className="acilis-ad">{o?.ad ?? "Biri"}</span>
              <span className="damga">{yakalandi ? "Yakalandı" : "Kaçtı"}</span>
              {t?.secim && <span className="acilis-tahmin">{t.dogru ? `Kelimeyi bildi: ${t.secim}` : `Tahmini: ${t.secim}`}</span>}
            </div>
          );
        })}
      </div>
      <p className="acilis-kelime">
        Kelime <b>{s.kelime}</b>
      </p>
    </div>
  );
}

export function HainAcilis({ g }: { g: OdaGorunumu }) {
  const [adim, setAdim] = useState(0);
  const h = g.hain;
  const sonuclar = h?.sonuclar ?? [];
  const benimMasam = h && h.rol !== "izleyici" ? sonuclar[h.masa] : sonuclar[0];
  const yakalandi = benimMasam ? benimMasam.hainler.every((x) => benimMasam.yakalananlar.includes(x)) : false;
  useEffect(() => {
    const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!azHareket) ses.davul();
    const t = setTimeout(
      () => {
        setAdim(1);
        if (yakalandi) ses.acilis();
        else ses.kacti();
      },
      azHareket ? 0 : 1300,
    );
    return () => clearTimeout(t);
  }, [yakalandi]);
  if (!benimMasam) return null;
  const puan = g.elPuanlari?.[g.ben.id] ?? 0;
  const oylar = Object.entries(benimMasam.oylar)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const enCok = Math.max(1, ...oylar.map(([, n]) => n));
  return (
    <div className={`acilis-ekrani ${adim === 0 ? "gerilim" : yakalandi ? "iyi" : "kotu"}`}>
      {adim === 0 ? (
        <div className="gerilim-yazi">
          <span>Hain</span>
          <span className="noktalar" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        </div>
      ) : (
        <>
          <MasaSonucu g={g} s={benimMasam} buyuk />
          {h?.rol !== "izleyici" && (
            <p className={`el-puani ${puan > 0 ? "arti" : ""}`}>{puan > 0 ? <Sayi deger={puan} onEk="+" /> : "Bu el puan yok"}</p>
          )}
          {oylar.length > 0 && (
            <ul className="oy-dokumu" aria-label="Oylar">
              {oylar.map(([kim, n]) => (
                <li key={kim} className={benimMasam.hainler.includes(kim) ? "hain" : ""}>
                  <span className="oy-ad">
                    {oyuncuBul(g, kim)?.emoji} {adBul(g, kim)}
                  </span>
                  <span className="oy-cubuk" style={{ width: `${(n / enCok) * 100}%` }} />
                  <span className="oy-sayi">{n}</span>
                </li>
              ))}
            </ul>
          )}
          {sonuclar.length > 1 && (
            <ul className="diger-masalar">
              {sonuclar
                .filter((s) => s !== benimMasam)
                .map((s) => (
                  <MasaSonucu key={s.masa} g={g} s={s} />
                ))}
            </ul>
          )}
          <GecDugmesi g={g} yazi="Sonraki el" />
        </>
      )}
    </div>
  );
}

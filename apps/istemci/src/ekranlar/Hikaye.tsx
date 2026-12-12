/**
 * Yol Hikâyesi ekranları: tanışma, hamle, açılış, kürsü.
 * Telefon bir kart gibi: kısa yazı, büyük düğme. Asıl oyun sesli oynanır; ekran yalnız fitili ateşler.
 */
import { KURSU_DINLEME_MS, type Hamle, type HikayeGorunumu, type HikayeSatiri, type OdaGorunumu } from "@yol/protokol";
import { useEffect, useState } from "react";
import { soket } from "../baglanti";
import { Bekleyenler } from "../bilesenler/Oyuncu";
import { adBul, Baslik, GecDugmesi, oyuncuBul, Sayi } from "../bilesenler/ortak";
import { useKalan } from "../bilesenler/Sayac";
import { OtobusResmi, SahneResmi } from "../bilesenler/Sahne";
import { ses } from "../ses";

const AZ_HAREKET = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const HAMLE_ETIKETI: Record<Hamle, string> = { iyilik: "İyilik", kazik: "Kazık", ortak: "Ortaklık" };

function Izleyici() {
  return <Baslik alt="Bu oyun bitince sen de bir karakter oluyorsun.">Bu oyunu izliyorsun</Baslik>;
}

/** Basılı tutunca açılan gizli görev. Yanındakiler göremesin. */
export function GizliGorev({ metin, kucuk, acildi }: { metin: string; kucuk?: boolean; acildi?: () => void }) {
  const [acik, setAcik] = useState(false);
  const ac = () => {
    if (!acik) ses.kart();
    setAcik(true);
    acildi?.();
  };
  const kapa = () => setAcik(false);
  return (
    <button
      className={`gizli-gorev ${acik ? "acik" : ""} ${kucuk ? "kucuk" : ""}`}
      aria-label={acik ? `Gizli görevin: ${metin}` : "Gizli görevine bakmak için basılı tut"}
      onPointerDown={ac}
      onPointerUp={kapa}
      onPointerLeave={kapa}
      onPointerCancel={kapa}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && ac()}
      onKeyUp={kapa}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="gorev-yuz arka" aria-hidden={acik}>
        <span className="gorev-muhur" aria-hidden>
          GİZLİ
        </span>
        <span>{kucuk ? "Görevin: basılı tut" : "Gizli görevin. Basılı tut, kimse görmesin."}</span>
      </span>
      <span className="gorev-yuz on" aria-hidden={!acik}>
        <span className="gorev-ust">Gizli görev</span>
        <span className="gorev-metin">{metin}</span>
      </span>
    </button>
  );
}

// ---------- Tanışma ----------

export function Tanisma({ g }: { g: OdaGorunumu }) {
  const h = g.hikaye;
  const [gordu, setGordu] = useState(false);
  const ben = oyuncuBul(g, g.ben.id);
  useEffect(() => {
    ses.korna();
  }, []);
  if (!h?.karakter) return <Izleyici />;
  return (
    <div className="tanisma">
      <OtobusResmi yazi="SEFER BAŞLIYOR" />
      <p className="sefer">{h.sefer}</p>
      <section className="unvan-karti">
        <span className="unvan-ust">Bu yolculukta sen</span>
        <strong className="unvan">{h.karakter.rol}</strong>
        <span className="unvan-huy">{h.karakter.huy}</span>
      </section>
      <p className="sesli-not">
        <span aria-hidden>📣</span> Unvanını yüksek sesle oku
      </p>
      {h.hedef && <GizliGorev metin={h.hedef} acildi={() => setGordu(true)} />}
      <button
        className="dugme ana genis buyuk"
        disabled={!gordu || ben?.tamam}
        onClick={() => {
          ses.onay();
          soket.emit("oyun:hazir");
        }}
      >
        {ben?.tamam ? "Herkesi bekliyoruz" : gordu ? "Tamam" : "Önce görevine bak"}
      </button>
      <Bekleyenler oyuncular={g.oyuncular.filter((o) => o.rol)} />
      <GecDugmesi g={g} yazi="Yola çık" />
    </div>
  );
}

// ---------- Sahne kartı ----------

function SahneKarti({ h, kucuk }: { h: HikayeGorunumu; kucuk?: boolean }) {
  if (!h.sahne) return null;
  return (
    <section className={`sahne-karti ${kucuk ? "kucuk" : ""}`}>
      <SahneResmi resim={h.sahne.resim} kucuk={kucuk} />
      <div className="sahne-yazi">
        <span className="sahne-yer">{h.sahne.yer}</span>
        <p className="sahne-olay">{h.sahne.olay}</p>
      </div>
    </section>
  );
}

function TersSeridi({ g, h }: { g: OdaGorunumu; h: HikayeGorunumu }) {
  if (!h.tersKose) return null;
  const ek = h.kura ? `Kura sana ${adBul(g, h.kura)} adını çıkardı.` : undefined;
  return (
    <div className={`ters-serit t-${h.tersKose.id}`} role="note">
      <b>{h.tersKose.baslik}</b>
      <span>{h.tersKose.metin}</span>
      {ek && <span className="ters-ek">{ek}</span>}
    </div>
  );
}

// ---------- Hamle ----------

export function HamleEkrani({ g }: { g: OdaGorunumu }) {
  const h = g.hikaye;
  const [hedef, setHedef] = useState<string | undefined>(h?.benimHamlem?.hedef ?? h?.kura);
  const [hata, setHata] = useState<string>();
  if (!h?.karakter || !h.sahne) return <Izleyici />;
  const adaylar = g.oyuncular.filter((o) => o.id !== g.ben.id && o.rol);
  const secili = h.benimHamlem;
  const gonder = (hamle: Hamle) => {
    if (!hedef) return;
    soket.emit("oyun:hamle", { hedef, hamle }, (y) => {
      if (y.tamam) {
        if (hamle === "kazik") ses.damga();
        else ses.onay();
        setHata(undefined);
      } else {
        ses.hata();
        setHata(y.hata);
      }
    });
  };
  return (
    <div className="hamle-ekrani">
      <SahneKarti h={h} kucuk />
      <TersSeridi g={g} h={h} />
      <h2 className="adim-baslik">
        <span className="adim-no">1</span> Kime?
      </h2>
      <div className="hedef-izgara">
        {adaylar.map((o) => {
          const kilitli = !!h.kura && h.kura !== o.id;
          const sec = hedef === o.id;
          return (
            <button
              key={o.id}
              className={`hedef g${o.grup} ${sec ? "secili" : ""} ${h.yildiz === o.id ? "yildiz" : ""}`}
              aria-pressed={sec}
              disabled={kilitli}
              onClick={() => {
                ses.tik();
                setHedef(o.id);
              }}
            >
              <span className="hedef-emoji" aria-hidden>
                {o.emoji}
              </span>
              <span className="hedef-ad">{o.ad}</span>
              <span className="hedef-rol">{o.rol}</span>
              {h.yildiz === o.id && (
                <span className="hedef-yildiz" aria-label="bu bölümün yıldızı">
                  ★
                </span>
              )}
            </button>
          );
        })}
      </div>
      <h2 className="adim-baslik">
        <span className="adim-no">2</span> Ne yapıyorsun?
      </h2>
      <div className="hamle-dugmeler">
        {(["iyilik", "ortak", "kazik"] as Hamle[]).map((m) => {
          const bu = secili?.hamle === m && secili.hedef === hedef;
          return (
            <button key={m} className={`hamle-dugme h-${m} ${bu ? "secili" : ""}`} disabled={!hedef} aria-pressed={bu} onClick={() => gonder(m)}>
              <span className="hamle-tur">{HAMLE_ETIKETI[m]}</span>
              <span className="hamle-yazi">{h.sahne!.secenekler[m]}</span>
              {bu && <span className="muhur">Seçtin</span>}
            </button>
          );
        })}
      </div>
      {!hedef && <p className="not orta">Önce birini seç.</p>}
      {secili && (
        <p className="not orta secim-notu">
          {adBul(g, secili.hedef)} için {HAMLE_ETIKETI[secili.hamle].toLocaleLowerCase("tr")}. Süre bitene kadar değiştirebilirsin.
        </p>
      )}
      {hata && <p className="hata">{hata}</p>}
      {h.hedef && <GizliGorev metin={h.hedef} kucuk />}
      <Bekleyenler oyuncular={g.oyuncular.filter((o) => o.rol)} />
      <GecDugmesi g={g} yazi="Hamleleri aç" />
    </div>
  );
}

// ---------- Açılış ----------

function PuanCipleri({ g, s }: { g: OdaGorunumu; s: HikayeSatiri }) {
  const p = Object.entries(s.puanlar).filter(([, n]) => n !== 0);
  if (!p.length) return null;
  return (
    <span className="puan-cipleri">
      {p.map(([kim, n]) => (
        <span key={kim} className={`puan-cip ${n > 0 ? "arti" : "eksi"} ${kim === g.ben.id ? "ben" : ""}`}>
          {adBul(g, kim)} {n > 0 ? `+${n}` : n}
        </span>
      ))}
    </span>
  );
}

const SATIR_ARASI = 1700;

export function HikayeAcilis({ g }: { g: OdaGorunumu }) {
  const h = g.hikaye;
  const satirlar = h?.satirlar ?? [];
  const [az] = useState(AZ_HAREKET);
  const [gorunen, setGorunen] = useState(az ? satirlar.length : 0);
  const [flas, setFlas] = useState(!az);
  useEffect(() => {
    if (az) return;
    ses.davul();
    const zamanlar: ReturnType<typeof setTimeout>[] = [setTimeout(() => setFlas(false), 700)];
    for (let i = 0; i < satirlar.length; i++) {
      zamanlar.push(
        setTimeout(
          () => {
            setGorunen(i + 1);
            const s = satirlar[i]!;
            if (s.tur === "ihanet" || s.tur === "kazik" || s.tur === "karsilikliKazik") ses.kacti();
            else if (s.tur === "ozel") ses.bildi();
            else ses.acilis();
          },
          1200 + i * SATIR_ARASI,
        ),
      );
    }
    return () => zamanlar.forEach(clearTimeout);
    // Açılış bir kez oynar; satırlar bu ekranda değişmez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!h) return null;
  const bitti = gorunen >= satirlar.length;
  const herkeseGorunen = new Set(satirlar.map((s) => s.metin));
  const bana = (h.benimSatirlarim ?? []).filter((m) => !herkeseGorunen.has(m));
  const puan = g.elPuanlari?.[g.ben.id];
  return (
    <div className="hikaye-acilis">
      {flas && <div className="flas" aria-hidden />}
      <SahneKarti h={h} kucuk />
      <ol className="olay-satirlari" aria-live="polite">
        {satirlar.slice(0, gorunen).map((s, i) => (
          <li key={i} className={`olay-satiri o-${s.tur} ${s.kisiler.includes(g.ben.id) ? "benim" : ""}`}>
            <p>{s.metin}</p>
            <PuanCipleri g={g} s={s} />
          </li>
        ))}
        {!bitti && (
          <li className="olay-bekle" aria-hidden>
            <span className="noktalar">
              <i />
              <i />
              <i />
            </span>
          </li>
        )}
      </ol>
      {bitti && h.tumHamleler && (
        <section className="ifsa">
          <h2>Herkesin hamlesi</h2>
          <ul>
            {h.tumHamleler.map((m) => (
              <li key={m.a} className={`h-${m.hamle}`}>
                <b>{adBul(g, m.a)}</b> → {adBul(g, m.b)}: {HAMLE_ETIKETI[m.hamle]}
              </li>
            ))}
          </ul>
        </section>
      )}
      {bitti && h.karakter && (
        <section className="sana-olan">
          {bana.map((m) => (
            <p key={m}>{m}</p>
          ))}
          {puan !== undefined && puan !== 0 ? (
            <p className={`el-puani ${puan > 0 ? "arti" : "eksi"}`}>{puan > 0 ? <Sayi deger={puan} onEk="+" /> : `${puan}`}</p>
          ) : (
            <p className="not orta">Bu bölüm puanın değişmedi.</p>
          )}
        </section>
      )}
      {bitti && <GecDugmesi g={g} yazi="Devam" />}
    </div>
  );
}

// ---------- Kürsü ----------

export function Kursu({ g, alinma }: { g: OdaGorunumu; alinma: number }) {
  const h = g.hikaye;
  const k = h?.kursu;
  const kalan = useKalan(g.kalanMs, alinma);
  const gecen = g.sureMs !== undefined && kalan !== undefined ? g.sureMs - kalan : KURSU_DINLEME_MS;
  const dinle = Math.max(0, Math.ceil((KURSU_DINLEME_MS - gecen) / 1000));
  const sonuc = k?.sonuc;
  useEffect(() => {
    if (!sonuc) return;
    if (sonuc.inandi) ses.acilis();
    else ses.kacti();
  }, [sonuc]);
  if (!h || !k) return null;
  const sanik = oyuncuBul(g, k.sanik);
  const benim = k.sanik === g.ben.id;
  const oyVer = (oy: "inandik" | "inanmadik") => {
    ses.damga();
    soket.emit("oyun:kursu", { oy });
  };
  const toplamOy = k.inandik + k.inanmadik;
  return (
    <div className={`kursu ${sonuc ? (sonuc.inandi ? "inandi" : "inanmadi") : ""}`}>
      <SahneResmi resim="kursu" kucuk />
      <p className="kursu-ust">Kürsü</p>
      <h1 className="kursu-sanik">
        <span aria-hidden>{sanik?.emoji}</span> {sanik?.ad ?? "Biri"}
      </h1>
      <p className="kursu-soru">{k.soru}</p>
      {sonuc ? (
        <section className="karar">
          <span className="karar-damga">{sonuc.inandi ? "İnandılar" : "İnanmadılar"}</span>
          <p>{sonuc.metin}</p>
        </section>
      ) : benim ? (
        <section className="savun">
          <strong>Ayağa kalk. Savun kendini.</strong>
          <span>Yüksek sesle. Otobüs dinliyor.</span>
        </section>
      ) : !h.karakter ? (
        <p className="not orta">Dinle, sonra kararı gör.</p>
      ) : (
        <div className="kursu-dugmeler">
          <button className={`dugme dev inandim ${k.oyum === "inandik" ? "secili" : ""}`} disabled={dinle > 0} onClick={() => oyVer("inandik")}>
            İnandım
          </button>
          <button className={`dugme dev inanmadim ${k.oyum === "inanmadik" ? "secili" : ""}`} disabled={dinle > 0} onClick={() => oyVer("inanmadik")}>
            İnanmadım
          </button>
          <p className="not orta">{dinle > 0 ? `Önce dinle. Oy ${dinle} saniye sonra açılıyor.` : k.oyum ? "Oyun alındı. Değiştirebilirsin." : "Karar senin."}</p>
        </div>
      )}
      <div className="kursu-sayim" aria-label={`${k.inandik} inandı, ${k.inanmadik} inanmadı, ${k.toplam} kişiden`}>
        <span className="evet" style={{ flexGrow: Math.max(k.inandik, 0.001) }} />
        <span className="hayir" style={{ flexGrow: Math.max(k.inanmadik, 0.001) }} />
        <span className="bos" style={{ flexGrow: Math.max(k.toplam - toplamOy, 0.001) }} />
      </div>
      <p className="kursu-rakam">
        {k.inandik} inandı · {k.inanmadik} inanmadı · {k.toplam - toplamOy} düşünüyor
      </p>
      {!sonuc && <GecDugmesi g={g} yazi="Kararı aç" />}
    </div>
  );
}

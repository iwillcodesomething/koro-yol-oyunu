import { EN_AZ_OYUNCU, EN_COK_GRUP, EN_COK_OYUNCU, SAHNE, SARKI_EL, type Mod, type OdaGorunumu } from "@yol/protokol";
import { useState } from "react";
import { odadanAyril, soket } from "../baglanti";
import { Bas } from "../bilesenler/Oyuncu";
import { takimAdi } from "../bilesenler/ortak";
import { QrKod } from "../bilesenler/QrKod";
import { ses } from "../ses";
import { webAdresi } from "../sunucu-adresi";
import { useYerelOda } from "../yerel-durum";
import { Defter } from "./Defter";
import { cevapliSayisi, Test, testTipim } from "./Test";

const MODLAR: Record<Mod, { ad: string; ozet: string }> = {
  hikaye: {
    ad: "Yol Hikâyesi",
    ozet: "Hepiniz hikâyenin içindesiniz. Her sahnede otobüs karar verir, hikâye o yöne döner. Her yolculuk başka biter.",
  },
  sarki: { ad: "Şarkı Savaşı", ozet: "Ek oyun. Takımlar sırayla içinde o kelime geçen bir şarkı söyler." },
};

function Adim({ ad, deger, az, cok, degistir }: { ad: string; deger: number; az: number; cok: number; degistir: (n: number) => void }) {
  return (
    <div className="adim">
      <span className="adim-ad">{ad}</span>
      <button aria-label={`${ad} azalt`} disabled={deger <= az} onClick={() => degistir(deger - 1)}>
        −
      </button>
      <strong>{deger}</strong>
      <button aria-label={`${ad} artır`} disabled={deger >= cok} onClick={() => degistir(deger + 1)}>
        +
      </button>
    </div>
  );
}

export function Lobi({ g, cikis }: { g: OdaGorunumu; cikis: () => void }) {
  const [mesaj, setMesaj] = useState<string>();
  const [acik, setAcik] = useState<"test" | "defter">();
  const host = g.ben.host;
  const { mod, grupSayisi, elSayisi } = g.ayarlar;
  const n = g.oyuncular.length;
  const eksik = Math.max(0, EN_AZ_OYUNCU - n);
  const yerel = useYerelOda();
  const yerelAdresler = yerel ? yerel.adresler.map((a) => `${a}:${yerel.port}`) : [];
  const baglanti = yerel ? yerelAdresler[0] && `http://${yerelAdresler[0]}/?oda=${g.kod}` : `${webAdresi()}/?oda=${g.kod}`;
  const botlar = g.oyuncular.filter((o) => o.bot).length;
  const takimli = mod === "sarki";
  const sinir = mod === "hikaye" ? SAHNE : SARKI_EL;
  const kalabalik = n > 16;

  const ayar = (yeni: Partial<OdaGorunumu["ayarlar"]>) => {
    ses.tik();
    soket.emit("oda:ayar", yeni);
  };

  const paylas = async () => {
    if (!baglanti) return;
    ses.tik();
    const metin = `Oyuna gel. Oda kodu ${g.kod}`;
    if (navigator.share) await navigator.share({ title: "Yol Hikâyesi", text: metin, url: baglanti }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(`${metin}\n${baglanti}`).catch(() => {});
      setMesaj("Bağlantı kopyalandı");
    }
  };

  if (acik === "test") return <Test kapat={() => setAcik(undefined)} />;
  if (acik === "defter") return <Defter g={g} kapat={() => setAcik(undefined)} />;
  const tipim = testTipim();
  const cevapli = cevapliSayisi();
  const testliSayisi = g.oyuncular.filter((o) => o.testli).length;
  const insanSayisi = g.oyuncular.filter((o) => !o.bot).length;

  const kisiler = (uyeler: typeof g.oyuncular) => (
    <div className={`lobi-kisiler ${kalabalik ? "sik" : ""}`}>
      {uyeler.map((o) => (
        <span key={o.id} className={`lobi-kisi ${o.id === g.ben.id ? "ben" : ""}`} title={o.ad}>
          <Bas o={o} boy="kucuk" />
          {!kalabalik && <span>{o.ad}</span>}
        </span>
      ))}
    </div>
  );

  return (
    <div className="ekran lobi">
      <section className="davet">
        <div className="oda-kodu">
          <span className="etiket">Oda kodu</span>
          <strong>{g.kod}</strong>
          {host && yerel && <span className="adres">{yerelAdresler.join("  ")}</span>}
          {host && !yerel && baglanti && (
            <button className="dugme sade kucuk" onClick={() => void paylas()}>
              Bağlantıyı paylaş
            </button>
          )}
        </div>
        {host && baglanti && <QrKod metin={baglanti} boyut={112} />}
      </section>
      {host && yerel && <p className="aciklama">Herkes bu telefonun hotspot'una bağlanıp kodu kamerayla okutsun. Uygulama gerekmez.</p>}
      {host && !baglanti && <p className="aciklama">Hotspot'u ya da Wi-Fi'ı aç. Katılım kodu birkaç saniyede burada çıkar.</p>}

      <section className="mod-sec" aria-label="Oyun">
        {host ? (
          <div className="sekmeler">
            {(Object.keys(MODLAR) as Mod[]).map((m) => (
              <button key={m} className={m === mod ? "secili" : ""} aria-pressed={m === mod} onClick={() => ayar({ mod: m })}>
                {MODLAR[m].ad}
              </button>
            ))}
          </div>
        ) : (
          <p className="mod-ad">{MODLAR[mod].ad}</p>
        )}
        <p className="aciklama">{MODLAR[mod].ozet}</p>
        {mod === "hikaye" && g.olasilik && (
          <p className="olasilik">
            Bu kadroyla <b>{g.olasilik}</b> farklı hikâye çıkabilir.
          </p>
        )}
      </section>

      {mod === "hikaye" && (
        <section className="lobi-araclar">
          <button
            className="arac"
            onClick={() => {
              ses.kart();
              setAcik("test");
            }}
          >
            <b>Kişilik testi</b>
            <span>{tipim ? `Tipin: ${tipim.ad}` : cevapli ? `${cevapli} soru cevaplı, devam et` : "18 soru, iki dakika"}</span>
          </button>
          <button
            className="arac"
            onClick={() => {
              ses.kart();
              setAcik("defter");
            }}
          >
            <b>Koro defteri</b>
            <span>{g.defter?.toplam ? `${g.defter.toplam} kayıt, sen de yaz` : "Söz, huy, anı ekle"}</span>
          </button>
        </section>
      )}

      <section className="lobi-oyuncular">
        <p className="etiket">
          {n} kişi
          {mod === "hikaye" && insanSayisi > 0 && <span className="testli-sayi">{testliSayisi}/{insanSayisi} testi çözdü</span>}
        </p>
        {takimli ? (
          <div className={`takimlar n${grupSayisi}`}>
            {Array.from({ length: grupSayisi }, (_, t) => {
              const uyeler = g.oyuncular.filter((o) => o.grup === t);
              const benim = g.ben.grup === t;
              return (
                <div key={t} className={`takim g${t}`}>
                  <button
                    className="takim-baslik"
                    disabled={benim}
                    onClick={() => {
                      ses.tik();
                      soket.emit("oda:grup", { grup: t });
                    }}
                  >
                    {takimAdi(t)} <span>{benim ? "sen" : "geç"}</span>
                  </button>
                  {kisiler(uyeler)}
                </div>
              );
            })}
          </div>
        ) : (
          kisiler(g.oyuncular)
        )}
        {eksik > 0 && <p className="aciklama">{eksik} kişi daha lazım. Deneme için bot ekleyebilirsin.</p>}
      </section>

      {host ? (
        <footer className="alt">
          <div className="adimlar">
            <Adim ad={mod === "hikaye" ? "Sahne" : "El"} deger={elSayisi} az={sinir.enAz} cok={sinir.enCok} degistir={(x) => ayar({ elSayisi: x })} />
            {takimli && <Adim ad="Takım" deger={grupSayisi} az={2} cok={EN_COK_GRUP} degistir={(x) => ayar({ grupSayisi: x })} />}
            <Adim
              ad="Bot"
              deger={botlar}
              az={0}
              cok={Math.max(botlar, EN_COK_OYUNCU - (n - botlar))}
              degistir={(x) => {
                ses.tik();
                soket.emit(x > botlar ? "oda:botEkle" : "oda:botCikar");
              }}
            />
          </div>
          {mesaj && <p className="hata">{mesaj}</p>}
          <div className="sayfa-dugmeler">
            {takimli && (
              <button
                className="dugme ikincil"
                onClick={() => {
                  ses.kart();
                  soket.emit("oda:karistir");
                }}
              >
                Karıştır
              </button>
            )}
            <button
              className="dugme ana"
              disabled={eksik > 0}
              onClick={() =>
                soket.emit("oyun:baslat", (y) => {
                  if (!y.tamam) {
                    ses.hata();
                    setMesaj(y.hata);
                  } else ses.korna();
                })
              }
            >
              Başla
            </button>
          </div>
        </footer>
      ) : (
        <footer className="alt">
          <p className="aciklama">
            Oda sahibi başlatınca oyun açılır. {elSayisi} {mod === "hikaye" ? "sahne" : "el"}.
          </p>
          <button
            className="dugme sade"
            onClick={() => {
              odadanAyril();
              cikis();
            }}
          >
            Odadan çık
          </button>
        </footer>
      )}
    </div>
  );
}

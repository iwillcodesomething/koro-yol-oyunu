import {
  EN_AZ_EL,
  EN_AZ_OYUNCU,
  EN_COK_EL,
  EN_COK_GRUP,
  GRUPLAR,
  KELIME_UZUNLUGU,
  KISI_BASI_KELIME,
  type Mod,
  type OdaGorunumu,
} from "@yol/protokol";
import { useState } from "react";
import { odadanAyril, soket } from "../baglanti";
import { OyuncuRozeti } from "../bilesenler/Oyuncu";
import { QrKod } from "../bilesenler/QrKod";
import { ses } from "../ses";
import { webAdresi } from "../sunucu-adresi";
import { useYerelOda } from "../yerel-durum";

const MODLAR: Record<Mod, { emoji: string; ad: string; ozet: string }> = {
  hain: { emoji: "🕵️", ad: "Hain Kim", ozet: "Kelimeyi bilmeyeni bul" },
  sarki: { emoji: "🎤", ad: "Şarkı Savaşı", ozet: "Takımlar şarkıyla kapışır" },
};

function grupBasligi(mod: Mod, g: number, tek: boolean): string {
  if (tek) return "Yolcular";
  return mod === "hain" ? `${GRUPLAR[g]?.ad ?? ""} masa` : (GRUPLAR[g]?.cogul ?? "");
}

function Adim({ ad, deger, az, cok, degistir }: { ad: string; deger: number; az: number; cok: number; degistir: (n: number) => void }) {
  return (
    <div className="adim-sira">
      <span>{ad}</span>
      <div className="adim">
        <button aria-label={`${ad} azalt`} disabled={deger <= az} onClick={() => degistir(deger - 1)}>
          −
        </button>
        <strong>{deger}</strong>
        <button aria-label={`${ad} artır`} disabled={deger >= cok} onClick={() => degistir(deger + 1)}>
          +
        </button>
      </div>
    </div>
  );
}

export function Lobi({ g, cikis }: { g: OdaGorunumu; cikis: () => void }) {
  const [mesaj, setMesaj] = useState<string>();
  const [kelime, setKelime] = useState("");
  const host = g.ben.host;
  const { mod, grupSayisi, elSayisi } = g.ayarlar;
  const eksik = Math.max(0, EN_AZ_OYUNCU - g.oyuncular.length);
  const yerel = useYerelOda();
  const yerelAdresler = yerel ? yerel.adresler.map((a) => `${a}:${yerel.port}`) : [];
  const baglanti = yerel ? yerelAdresler[0] && `http://${yerelAdresler[0]}/?oda=${g.kod}` : `${webAdresi()}/?oda=${g.kod}`;
  const botlar = g.oyuncular.filter((o) => o.bot).length;
  const tek = grupSayisi === 1;

  const ayar = (yeni: Partial<OdaGorunumu["ayarlar"]>) => {
    ses.tik();
    soket.emit("oda:ayar", yeni);
  };

  const kelimeEkle = () => {
    const k = kelime.trim();
    if (!k) return;
    soket.emit("oda:kelime", { kelime: k }, (y) => {
      if (y.tamam) {
        ses.onay();
        setKelime("");
        setMesaj(undefined);
      } else {
        ses.hata();
        setMesaj(y.hata);
      }
    });
  };

  const paylas = async () => {
    if (!baglanti) return;
    ses.tik();
    const metin = `Oyuna gel! Oda kodu ${g.kod}`;
    if (navigator.share) await navigator.share({ title: "Yol Hikâyesi", text: metin, url: baglanti }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(`${metin}\n${baglanti}`).catch(() => {});
      setMesaj("Bağlantı kopyalandı");
    }
  };

  return (
    <div className="lobi">
      <section className="davet">
        <div className="oda-kodu">
          <span>Oda</span>
          <strong>{g.kod}</strong>
        </div>
        {host &&
          (baglanti ? (
            <div className="qr-kutu">
              <QrKod metin={baglanti} boyut={168} />
              <div className="qr-yazi">
                <p>{yerel ? "Hotspot'a bağlansınlar, kamerayla okutsunlar. Uygulama gerekmez." : "Kamerayla okutsunlar ya da kodu yazsınlar."}</p>
                {yerel ? (
                  <p className="adres">{yerelAdresler.join("  ")}</p>
                ) : (
                  <button className="dugme kucuk ikincil" onClick={() => void paylas()}>
                    Paylaş
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="not">Hotspot'u ya da Wi-Fi'ı aç. Katılım kodu birkaç saniyede burada belirir.</p>
          ))}
      </section>

      <section className="mod-secimi" aria-label="Oyun">
        {(Object.keys(MODLAR) as Mod[]).map((m) => {
          const secili = m === mod;
          if (!host && !secili) return null;
          return (
            <button
              key={m}
              className={`mod-karti ${m} ${secili ? "secili" : ""}`}
              disabled={!host}
              aria-pressed={secili}
              onClick={() => ayar({ mod: m })}
            >
              <span className="mod-emoji" aria-hidden>
                {MODLAR[m].emoji}
              </span>
              <b>{MODLAR[m].ad}</b>
              <span>{MODLAR[m].ozet}</span>
            </button>
          );
        })}
      </section>

      <section className={`gruplar n${grupSayisi}`}>
        {Array.from({ length: grupSayisi }, (_, gi) => {
          const uyeler = g.oyuncular.filter((o) => o.grup === gi);
          const benim = g.ben.grup === gi;
          return (
            <div key={gi} className={`grup g${gi} ${tek ? "tek" : ""}`}>
              <button
                className="grup-baslik"
                disabled={tek || benim}
                onClick={() => {
                  ses.tik();
                  soket.emit("oda:grup", { grup: gi });
                }}
              >
                <span>{grupBasligi(mod, gi, tek)}</span>
                <span className="grup-sayi">{tek ? g.oyuncular.length : benim ? "sen buradasın" : `${uyeler.length} · geç`}</span>
              </button>
              <div className="grup-uyeler">
                {uyeler.map((o) => (
                  <OyuncuRozeti
                    key={o.id}
                    o={o}
                    ben={o.id === g.ben.id}
                    ek={o.host ? <span className="tac" aria-label="oda sahibi">👑</span> : undefined}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>
      {eksik > 0 && <p className="not">{eksik} kişi daha lazım. Yoksa bot ekle.</p>}

      {mod === "hain" && (
        <section className="kelime-kutusu">
          <h2>Grubun kelimeleri</h2>
          <p className="not">
            Muavinin adı, iç şakalar, koro hocasının lafı. 6 kelimeyi geçince oyuna karışır. Şu an {g.ozelKelimeSayisi} tane.
          </p>
          {g.benimKelimelerim.length < KISI_BASI_KELIME && (
            <form
              className="kelime-ekle"
              onSubmit={(e) => {
                e.preventDefault();
                kelimeEkle();
              }}
            >
              <input
                value={kelime}
                maxLength={KELIME_UZUNLUGU}
                placeholder="Bir kelime yaz"
                aria-label="Grubun kelimesi"
                onChange={(e) => setKelime(e.target.value)}
              />
              <button className="dugme ikincil" disabled={!kelime.trim()}>
                Ekle
              </button>
            </form>
          )}
          {g.benimKelimelerim.length > 0 && (
            <div className="kelime-cipleri">
              {g.benimKelimelerim.map((k) => (
                <button
                  key={k}
                  className="cip"
                  aria-label={`${k} kelimesini sil`}
                  onClick={() => {
                    ses.tik();
                    soket.emit("oda:kelimeSil", { kelime: k });
                  }}
                >
                  {k} <span aria-hidden>×</span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {host ? (
        <section className="kontrol">
          <Adim
            ad={mod === "hain" ? "Masa" : "Takım"}
            deger={grupSayisi}
            az={mod === "sarki" ? 2 : 1}
            cok={EN_COK_GRUP}
            degistir={(n) => ayar({ grupSayisi: n })}
          />
          <Adim ad="El" deger={elSayisi} az={EN_AZ_EL} cok={EN_COK_EL} degistir={(n) => ayar({ elSayisi: n })} />
          <Adim
            ad="Bot"
            deger={botlar}
            az={0}
            cok={40}
            degistir={(n) => {
              ses.tik();
              soket.emit(n > botlar ? "oda:botEkle" : "oda:botCikar");
            }}
          />
          {!tek && (
            <button
              className="dugme ikincil genis"
              onClick={() => {
                ses.kart();
                soket.emit("oda:karistir");
              }}
            >
              {mod === "hain" ? "Masaları karıştır" : "Takımları karıştır"}
            </button>
          )}
          <div className="baslat-alani">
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
              Başla
            </button>
          </div>
        </section>
      ) : (
        <p className="bekleme">
          Oda sahibi başlatınca {MODLAR[mod].ad} başlıyor. {elSayisi} el.
        </p>
      )}

      {mesaj && (
        <p className="not uyari-not" role="status">
          {mesaj}
        </p>
      )}

      <button
        className="dugme sade"
        onClick={() => {
          odadanAyril();
          cikis();
        }}
      >
        Odadan çık
      </button>
    </div>
  );
}

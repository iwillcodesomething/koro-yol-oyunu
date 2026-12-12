import { AD_UZUNLUGU } from "@yol/protokol";
import { useState } from "react";
import { odaOlustur, odayaKatil, sonAd, soket, yereleBaglan } from "../baglanti";
import { ses } from "../ses";
import { cevrimiciSunucuVar, UYGULAMA_ICINDE, yerelWsAdresi } from "../sunucu-adresi";

type Sonuc = { tamam: boolean; hata?: string };

export function Giris() {
  const [ad, setAd] = useState(sonAd());
  const [kod, setKod] = useState(() => new URLSearchParams(location.search).get("oda")?.toUpperCase().slice(0, 4) ?? "");
  const [telefonAdresi, setTelefonAdresi] = useState(() => localStorage.getItem("yol-son-telefon") ?? "");
  const [hata, setHata] = useState<string>();
  const [bekle, setBekle] = useState(false);
  // Uygulamada internet sunucusu yoksa katılım, oda sahibinin telefonuna bağlanarak olur.
  const telefondanKatil = UYGULAMA_ICINDE && !cevrimiciSunucuVar();
  const davetli = new URLSearchParams(location.search).has("oda");

  const calistir = async (is: () => Promise<Sonuc>) => {
    setHata(undefined);
    if (!ad.trim()) {
      ses.hata();
      return setHata("Önce adını yaz");
    }
    ses.tik();
    setBekle(true);
    try {
      const y = await is();
      if (!y.tamam) {
        ses.hata();
        setHata(y.hata ?? "Olmadı, bir daha dene");
      }
    } catch (e) {
      ses.hata();
      setHata(e instanceof Error ? e.message : "Olmadı, bir daha dene");
    } finally {
      setBekle(false);
    }
  };

  const buTelefondaAc = async (): Promise<Sonuc> => {
    const { yerelOdaHazirla } = await import("../yerel-oda");
    await yerelOdaHazirla();
    return odaOlustur(ad.trim());
  };

  const katil = async (): Promise<Sonuc> => {
    if (telefondanKatil) {
      const ws = yerelWsAdresi(telefonAdresi);
      if (!ws) return { tamam: false, hata: "Oda sahibinin ekranındaki adresi yaz, örneğin 192.168.43.1:8080" };
      localStorage.setItem("yol-son-telefon", telefonAdresi.trim());
      if (!(await yereleBaglan(ws))) {
        return { tamam: false, hata: "O telefona ulaşamadım. Aynı hotspot'a bağlı mısın?" };
      }
    } else if (!soket.connected) {
      return { tamam: false, hata: "Sunucuya ulaşamadım" };
    }
    return odayaKatil(kod, ad.trim());
  };

  return (
    <div className="giris">
      <div className="logo" aria-label="Yol Hikâyesi">
        <span className="logo-kart k1">🕵️</span>
        <span className="logo-kart k2">🎤</span>
        <h1>
          Yol
          <br />
          Hikâyesi
        </h1>
        <p>Otobüste koca grupla oynanır. Telefon senin kartın, oyun ağızdan.</p>
      </div>

      <label className="alan ad-alani">
        <span>Adın</span>
        <input
          value={ad}
          maxLength={AD_UZUNLUGU}
          autoComplete="nickname"
          placeholder="Adın ya da lakabın"
          onChange={(e) => setAd(e.target.value)}
        />
      </label>

      {davetli || !UYGULAMA_ICINDE || telefondanKatil ? (
        <form
          className="katil"
          onSubmit={(e) => {
            e.preventDefault();
            void calistir(katil);
          }}
        >
          {telefondanKatil && (
            <input
              className="adres-girdi"
              value={telefonAdresi}
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              placeholder="Oda sahibinin adresi, ör. 192.168.43.1:8080"
              aria-label="Oda sahibinin adresi"
              onChange={(e) => setTelefonAdresi(e.target.value)}
            />
          )}
          <div className="katil-sira">
            <input
              className="kod-girdi"
              value={kod}
              maxLength={4}
              autoCapitalize="characters"
              placeholder="KOD"
              aria-label="Oda kodu"
              onChange={(e) => setKod(e.target.value.toLocaleUpperCase("tr-TR").replace(/[^A-ZÇĞİÖŞÜ]/g, ""))}
            />
            <button className="dugme ana" disabled={bekle || kod.length !== 4}>
              Katıl
            </button>
          </div>
        </form>
      ) : null}

      {UYGULAMA_ICINDE && (
        <button className={`dugme ${davetli ? "ikincil" : "ana"} genis`} disabled={bekle} onClick={() => void calistir(buTelefondaAc)}>
          Bu telefonda oda aç
        </button>
      )}
      {UYGULAMA_ICINDE && !davetli && (
        <p className="not">İnternet gerekmez. Hotspot'u aç, arkadaşların bağlanıp ekrandaki kodu okutsun.</p>
      )}
      {(!UYGULAMA_ICINDE || cevrimiciSunucuVar()) && !davetli && (
        <button className="dugme ikincil genis" disabled={bekle} onClick={() => void calistir(() => odaOlustur(ad.trim()))}>
          {UYGULAMA_ICINDE ? "İnternet sunucusunda oda aç" : "Yeni oda aç"}
        </button>
      )}

      {hata && (
        <p className="hata" role="alert">
          {hata}
        </p>
      )}

      <div className="oyun-tanitim">
        <div className="tanitim hikaye">
          <b>🚌 Yol Hikâyesi</b>
          <span>Herkes saçma bir unvan ve gizli bir görev alır. Her bölüm birine iyilik ya da kazık. Hikâye sizi yazar.</span>
        </div>
        <div className="tanitim sarki">
          <b>🎤 Şarkı Savaşı</b>
          <span>Takımlar sırayla içinde o kelime geçen bir şarkı söyler. Takılan yanar.</span>
        </div>
      </div>
    </div>
  );
}

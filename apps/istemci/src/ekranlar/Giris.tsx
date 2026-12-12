import { AD_UZUNLUGU } from "@yol/protokol";
import { useState } from "react";
import { odaOlustur, odayaKatil, sonAd, soket, yereleBaglan } from "../baglanti";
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

  const calistir = async (is: () => Promise<Sonuc>) => {
    setHata(undefined);
    if (!ad.trim()) return setHata("Önce adını yaz");
    setBekle(true);
    try {
      const y = await is();
      if (!y.tamam) setHata(y.hata ?? "Bir sorun oldu");
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Bir sorun oldu");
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
      if (!ws) return { tamam: false, hata: "Oda sahibinin ekranındaki adresi yaz (örn. 192.168.43.1:8080)" };
      localStorage.setItem("yol-son-telefon", telefonAdresi.trim());
      if (!(await yereleBaglan(ws))) {
        return { tamam: false, hata: "O telefona ulaşılamadı. Aynı hotspot'a ya da Wi-Fi'a bağlı olduğundan emin ol." };
      }
    } else if (!soket.connected) {
      return { tamam: false, hata: "Sunucuya bağlanılamadı" };
    }
    return odayaKatil(kod, ad.trim());
  };

  return (
    <div className="giris">
      <section className="kart karsilama">
        <h1>Yol Hikâyesi</h1>
        <p>Herkes bir karakter, her hamle bir cümle. Uzun yolu birlikte komik bir hikâyeye çevirin.</p>
      </section>

      <label className="alan">
        <span>Adın</span>
        <input
          value={ad}
          maxLength={AD_UZUNLUGU}
          autoComplete="nickname"
          placeholder="Örn. Ayşe"
          onChange={(e) => setAd(e.target.value)}
        />
      </label>

      {UYGULAMA_ICINDE && (
        <>
          <button className="dugme buyuk" disabled={bekle} onClick={() => void calistir(buTelefondaAc)}>
            📡 Bu telefonda oda aç
          </button>
          <p className="ipucu">İnternet gerekmez. Önce telefonunun hotspot'unu aç; arkadaşların ona bağlanıp ekrandaki QR kodu okutsun.</p>
          <div className="ayirac">ya da</div>
        </>
      )}

      <section className="kart">
        <h2>{telefondanKatil ? "Başka telefondaki odaya katıl" : "Odaya katıl"}</h2>
        {telefondanKatil && (
          <>
            <p className="ipucu">En kolayı: oda sahibinin ekranındaki QR kodu kameranla okut. Ya da adresi buraya yaz:</p>
            <input
              className="adres-girdi"
              value={telefonAdresi}
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              placeholder="192.168.43.1:8080"
              aria-label="Oda sahibinin adresi"
              onChange={(e) => setTelefonAdresi(e.target.value)}
            />
          </>
        )}
        <form
          className="katil-form"
          onSubmit={(e) => {
            e.preventDefault();
            void calistir(katil);
          }}
        >
          <input
            className="kod-girdi"
            value={kod}
            maxLength={4}
            inputMode="text"
            autoCapitalize="characters"
            placeholder="KOD"
            aria-label="Oda kodu"
            onChange={(e) => setKod(e.target.value.toUpperCase().replace(/[^A-ZÇĞİÖŞÜ]/g, ""))}
          />
          <button className="dugme" disabled={bekle || kod.length !== 4}>Katıl</button>
        </form>
      </section>

      {!UYGULAMA_ICINDE && (
        <>
          <div className="ayirac">ya da</div>
          <button className="dugme ikincil buyuk" disabled={bekle} onClick={() => void calistir(() => odaOlustur(ad.trim()))}>
            Yeni oda aç
          </button>
        </>
      )}
      {UYGULAMA_ICINDE && cevrimiciSunucuVar() && (
        <button className="dugme ikincil" disabled={bekle} onClick={() => void calistir(() => odaOlustur(ad.trim()))}>
          İnternet sunucusunda oda aç
        </button>
      )}

      {hata && <p className="hata" role="alert">{hata}</p>}
    </div>
  );
}

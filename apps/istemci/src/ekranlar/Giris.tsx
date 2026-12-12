import { AD_UZUNLUGU } from "@yol/protokol";
import { useState } from "react";
import { odaOlustur, odayaKatil, sonAd } from "../baglanti";

export function Giris() {
  const [ad, setAd] = useState(sonAd());
  const [kod, setKod] = useState(() => new URLSearchParams(location.search).get("oda")?.toUpperCase().slice(0, 4) ?? "");
  const [hata, setHata] = useState<string>();
  const [bekle, setBekle] = useState(false);

  const calistir = async (is: () => Promise<{ tamam: boolean; hata?: string }>) => {
    setHata(undefined);
    if (!ad.trim()) return setHata("Önce adını yaz");
    setBekle(true);
    const y = await is();
    setBekle(false);
    if (!y.tamam) setHata(y.hata ?? "Bir sorun oldu");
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

      <section className="kart">
        <h2>Odaya katıl</h2>
        <form
          className="katil-form"
          onSubmit={(e) => {
            e.preventDefault();
            void calistir(() => odayaKatil(kod, ad.trim()));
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

      <div className="ayirac">ya da</div>

      <button className="dugme ikincil buyuk" disabled={bekle} onClick={() => void calistir(() => odaOlustur(ad.trim()))}>
        Yeni oda aç
      </button>

      {hata && <p className="hata" role="alert">{hata}</p>}
    </div>
  );
}

import { useEffect, useState } from "react";
import { sunucuAdresi, sunucuAdresiniKaydet, UYGULAMA_ICINDE } from "../sunucu-adresi";

type Tema = "sistem" | "acik" | "koyu";

function oku<T extends string>(anahtar: string, varsayilan: T): T {
  return (localStorage.getItem(anahtar) as T | null) ?? varsayilan;
}

export function ayarlariUygula() {
  const kok = document.documentElement;
  kok.dataset.tema = oku<Tema>("yol-tema", "sistem");
  kok.style.setProperty("--yazi-olcek", oku("yol-yazi", "1"));
}

ayarlariUygula();

export function Ayarlar({ kapat }: { kapat: () => void }) {
  const [tema, setTema] = useState<Tema>(oku("yol-tema", "sistem"));
  const [yazi, setYazi] = useState(Number(oku("yol-yazi", "1")));
  const [titresim, setTitresim] = useState(oku("yol-titresim", "acik") === "acik");
  const [adres, setAdres] = useState(sunucuAdresi() ?? "");

  useEffect(() => {
    localStorage.setItem("yol-tema", tema);
    localStorage.setItem("yol-yazi", String(yazi));
    localStorage.setItem("yol-titresim", titresim ? "acik" : "kapali");
    ayarlariUygula();
  }, [tema, yazi, titresim]);

  return (
    <div className="ayarlar kart">
      <div className="satir">
        <span>Tema</span>
        <div className="secenekler">
          {(["sistem", "acik", "koyu"] as const).map((t) => (
            <button key={t} className={tema === t ? "secili" : ""} onClick={() => setTema(t)}>
              {t === "sistem" ? "Otomatik" : t === "acik" ? "Açık" : "Koyu"}
            </button>
          ))}
        </div>
      </div>
      <div className="satir">
        <span>Yazı boyutu</span>
        <div className="secenekler">
          <button aria-label="Yazıyı küçült" onClick={() => setYazi((y) => Math.max(0.85, +(y - 0.1).toFixed(2)))}>A−</button>
          <button aria-label="Yazıyı büyüt" onClick={() => setYazi((y) => Math.min(1.5, +(y + 0.1).toFixed(2)))}>A+</button>
        </div>
      </div>
      <div className="satir">
        <span>Titreşim</span>
        <div className="secenekler">
          <button className={titresim ? "secili" : ""} onClick={() => setTitresim((x) => !x)}>
            {titresim ? "Açık" : "Kapalı"}
          </button>
        </div>
      </div>
      {UYGULAMA_ICINDE && (
        <form
          className="alan"
          onSubmit={(e) => {
            e.preventDefault();
            sunucuAdresiniKaydet(adres);
            location.reload();
          }}
        >
          <label htmlFor="sunucu-adresi">İnternet sunucusu (isteğe bağlı)</label>
          <input
            id="sunucu-adresi"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            placeholder="Boş bırak: oda telefonda açılır"
            value={adres}
            onChange={(e) => setAdres(e.target.value)}
          />
          <button className="dugme" type="submit">Kaydet ve yeniden bağlan</button>
        </form>
      )}
      <button className="dugme ikincil" onClick={kapat}>Kapat</button>
    </div>
  );
}

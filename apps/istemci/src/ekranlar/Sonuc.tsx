import type { OdaGorunumu, TurSonucu } from "@yol/protokol";
import { useEffect } from "react";
import { OyuncuRozeti } from "../bilesenler/Oyuncu";
import { ses, titret } from "../ses";
import { GecDugmesi, Soru, TUR_ADI, adBul } from "./ortak";

const YOL = "yol";

function Puan({ g, id }: { g: OdaGorunumu; id: string }) {
  const p = g.tur?.puanlar?.[id];
  if (!p) return null;
  return <span className="arti-puan">+{p}</span>;
}

function DoldurSonucu({ g, s }: { g: OdaGorunumu; s: Extract<TurSonucu, { tur: "doldur" }> }) {
  const enCok = Math.max(1, ...s.cevaplar.map((c) => c.oy));
  return (
    <ol className="sonuc-listesi">
      {s.cevaplar.slice(0, 8).map((c, i) => {
        const kazandi = s.kazananIdler.includes(c.yazanId) && c.oy > 0 && c.oy === s.cevaplar[0]!.oy;
        return (
          <li key={`${c.yazanId}-${i}`} className={`sonuc-bileti ${kazandi ? "kazanan" : ""}`} style={{ animationDelay: `${0.2 + i * 0.35}s` }}>
            <span className="sonuc-metin">{c.metin}</span>
            <span className="oy-cubugu" style={{ ["--oran" as string]: c.oy / enCok }} aria-hidden />
            <span className="sonuc-alt">
              <span className="yazan">{c.yazanId === YOL ? "Muavin yazdı" : adBul(g, c.yazanId)}</span>
              <span className="oy-sayisi">{c.oy} oy</span>
              {c.yazanId !== YOL && <Puan g={g} id={c.yazanId} />}
            </span>
            {kazandi && <span className="damga buyuk">Durağın en iyisi</span>}
          </li>
        );
      })}
      {s.cevaplar.length > 8 && <li className="not">ve {s.cevaplar.length - 8} cevap daha</li>}
    </ol>
  );
}

function KimYaparSonucu({ g, s }: { g: OdaGorunumu; s: Extract<TurSonucu, { tur: "kimYapar" }> }) {
  const kazananlar = s.kazananIdler.map((id) => g.oyuncular.find((o) => o.id === id)).filter((o) => o !== undefined);
  return (
    <div className="kim-sonuc">
      <p className="soru kucuk">{g.tur!.soru}</p>
      <div className="kazanan-sahne">
        {kazananlar.map((o) => (
          <div key={o.id} className="kazanan-kisi">
            <span className="dev-emoji" aria-hidden>{o.emoji}</span>
            <span className="kazanan-ad">{o.ad}</span>
          </div>
        ))}
        {kazananlar.length > 0 ? <span className="damga buyuk rozet">{s.rozet}</span> : <p className="not">Kimse oy vermedi. Herkes masum.</p>}
      </div>
      <ul className="oy-dagilimi">
        {s.oylar
          .filter((x) => x.oy > 0)
          .map((x, i) => {
            const o = g.oyuncular.find((y) => y.id === x.oyuncuId);
            if (!o) return null;
            return (
              <li key={x.oyuncuId} style={{ animationDelay: `${0.9 + i * 0.15}s` }}>
                <OyuncuRozeti o={o} kucuk ek={<span className="oy-sayisi">{x.oy}</span>} />
              </li>
            );
          })}
      </ul>
      {s.bilenler.length > 0 && (
        <p className="bilenler">
          Kalabalığı okuyanlar <strong>+50</strong>: {s.bilenler.map((id) => adBul(g, id)).join(", ")}
        </p>
      )}
    </div>
  );
}

function KimYazdiSonucu({ g, s }: { g: OdaGorunumu; s: Extract<TurSonucu, { tur: "kimYazdi" }> }) {
  const yazar = g.oyuncular.find((o) => o.id === s.yazanId);
  return (
    <div className="kim-sonuc">
      <section className="bilet itiraf-bileti">
        <p className="itiraf-soru">{g.tur!.soru}</p>
        <p className="itiraf">“{s.metin}”</p>
      </section>
      {yazar && (
        <div className="kazanan-sahne">
          <p className="yazan-baslik">Yazan</p>
          <div className="kazanan-kisi">
            <span className="dev-emoji" aria-hidden>{yazar.emoji}</span>
            <span className="kazanan-ad">{yazar.ad}</span>
            <Puan g={g} id={yazar.id} />
          </div>
        </div>
      )}
      <p className="bilenler">
        {s.dogruBilenler.length > 0
          ? <>Bilenler <strong>+100</strong>: {s.dogruBilenler.map((id) => adBul(g, id)).join(", ")}</>
          : "Kimse bilemedi. Usta işi."}
      </p>
      {s.kandirilan > 0 && <p className="not">{yazar?.ad ?? "Yazar"} {s.kandirilan} kişiyi kandırdı.</p>}
      {s.digerleri.length > 0 && (
        <ul className="digerleri">
          {s.digerleri.slice(0, 6).map((m, i) => (
            <li key={i}>“{m}”</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Sonuc({ g }: { g: OdaGorunumu }) {
  const tur = g.tur!;
  const s = tur.sonuc;
  const benimPuanim = tur.puanlar?.[g.ben.id] ?? 0;

  useEffect(() => {
    if (benimPuanim > 0) {
      const t = setTimeout(() => {
        ses.kazandi();
        titret([30, 40, 60]);
      }, 900);
      return () => clearTimeout(t);
    }
  }, [benimPuanim]);

  return (
    <div className={`sonuc sonuc-${tur.tur}`}>
      <p className="tur-adi">{TUR_ADI[tur.tur]}</p>
      {tur.tur === "doldur" && (
        <section className="bilet soru-bileti kucuk">
          <Soru metin={tur.soru} dolgu={s?.tur === "doldur" ? s.cevaplar[0]?.metin : undefined} />
        </section>
      )}
      {s?.tur === "doldur" && <DoldurSonucu g={g} s={s} />}
      {s?.tur === "kimYapar" && <KimYaparSonucu g={g} s={s} />}
      {s?.tur === "kimYazdi" && <KimYazdiSonucu g={g} s={s} />}

      {benimPuanim > 0 && <p className="benim-puan">Sen <strong>+{benimPuanim}</strong></p>}
      {tur.destanSatiri && (
        <p className="destan-satiri">
          <span className="destan-etiket">Yol defterine yazıldı</span>
          {tur.destanSatiri}
        </p>
      )}
      <GecDugmesi g={g} yazi={tur.no >= tur.toplam ? "Finale geç" : "Sonraki durak"} />
    </div>
  );
}

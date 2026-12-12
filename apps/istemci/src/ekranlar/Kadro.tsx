import type { OdaGorunumu } from "@yol/protokol";
import { OyuncuRozeti } from "../bilesenler/Oyuncu";

/** Oyunun başında herkes bu yolculuktaki unvanını görür. */
export function Kadro({ g }: { g: OdaGorunumu }) {
  const ben = g.oyuncular.find((o) => o.id === g.ben.id);
  const digerleri = g.oyuncular.filter((o) => o.id !== g.ben.id);
  return (
    <div className="kadro">
      {ben && (
        <section className="kadro-ben">
          <span className="kadro-emoji" aria-hidden>{ben.emoji}</span>
          <p className="kadro-sen">Bu yolculukta sen</p>
          <h1 className="unvan">{ben.unvan}</h1>
        </section>
      )}
      <ul className="kadro-liste">
        {digerleri.map((o, i) => (
          <li key={o.id} style={{ animationDelay: `${0.4 + i * 0.06}s` }}>
            <OyuncuRozeti o={o} kucuk />
            <span className="kadro-unvan">{o.unvan}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

import type { OyuncuOzeti } from "@yol/protokol";
import type { ReactNode } from "react";

/** Oyuncunun emojisi ve adı; rengi masasından ya da takımından gelir. */
export function OyuncuRozeti({ o, ben, kucuk, ek }: { o: OyuncuOzeti; ben?: boolean; kucuk?: boolean; ek?: ReactNode }) {
  return (
    <span className={`oyuncu g${o.grup} ${kucuk ? "kucuk" : ""} ${o.bagli ? "" : "kopuk"} ${ben ? "ben" : ""}`}>
      <span className="oyuncu-emoji" aria-hidden>
        {o.emoji}
      </span>
      <span className="oyuncu-ad">{o.ad}</span>
      {ek}
    </span>
  );
}

/** Kimin hazır olduğunu gösteren yuvarlaklar. */
export function Bekleyenler({ oyuncular }: { oyuncular: OyuncuOzeti[] }) {
  const hazir = oyuncular.filter((o) => o.tamam).length;
  return (
    <div className="bekleyenler" aria-label={`${hazir} kişi hazır, ${oyuncular.length} kişiden`}>
      <div className="bekleyen-sira">
        {oyuncular.map((o) => (
          <span key={o.id} className={`bekleyen ${o.tamam ? "tamam" : ""}`} title={o.ad}>
            {o.emoji}
          </span>
        ))}
      </div>
      <span className="bekleyen-sayi">
        {hazir}/{oyuncular.length}
      </span>
    </div>
  );
}

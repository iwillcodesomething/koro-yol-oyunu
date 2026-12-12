import type { OyuncuOzeti } from "@yol/protokol";

const RENKLER = 8;

/** Oyuncunun emojisi ve adı; rengi katıldığı sıradan gelir. */
export function OyuncuRozeti({
  o,
  ben,
  kucuk,
  ek,
}: {
  o: OyuncuOzeti;
  ben?: boolean;
  kucuk?: boolean;
  ek?: React.ReactNode;
}) {
  return (
    <span className={`oyuncu r${o.renk % RENKLER} ${kucuk ? "kucuk" : ""} ${o.bagli ? "" : "kopuk"} ${ben ? "ben" : ""}`}>
      <span className="oyuncu-emoji" aria-hidden>{o.emoji}</span>
      <span className="oyuncu-ad">{o.ad}</span>
      {ek}
    </span>
  );
}

/** Kimin yazdığını/oyladığını gösteren küçük yuvarlaklar. */
export function Bekleyenler({ oyuncular }: { oyuncular: OyuncuOzeti[] }) {
  const hazir = oyuncular.filter((o) => o.tamam).length;
  return (
    <div className="bekleyenler">
      <div className="bekleyen-sira">
        {oyuncular.map((o) => (
          <span key={o.id} className={`bekleyen r${o.renk % RENKLER} ${o.tamam ? "tamam" : ""}`} title={o.ad}>
            {o.emoji}
          </span>
        ))}
      </div>
      <span className="bekleyen-sayi">{hazir}/{oyuncular.length}</span>
    </div>
  );
}

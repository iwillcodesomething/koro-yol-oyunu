import type { Duygu, Zaman } from "@yol/protokol";

/**
 * Yer tutucu sahne görseli: görsel dosyaları gelene kadar etiketlerden üretilir.
 * Zemin (gökyüzü + yer) SVG, ön plan emojiler, efekt katmanı CSS.
 */
const GOKYUZU: Record<Zaman, Record<Duygu, [string, string]>> = {
  gunduz: {
    gergin: ["#f6c177", "#e07a5f"],
    komik: ["#8fd3ff", "#c7f0ff"],
    zafer: ["#ffd166", "#ff9f80"],
    felaket: ["#9aa5b1", "#5c6773"],
  },
  gece: {
    gergin: ["#1d2147", "#3d2c5e"],
    komik: ["#24305e", "#4a5fa8"],
    zafer: ["#2b1b4a", "#7a3e7a"],
    felaket: ["#10131f", "#2c3140"],
  },
};

const ZEMIN: Record<Duygu, string> = {
  gergin: "#8a6d3b",
  komik: "#6bbf59",
  zafer: "#e6b84f",
  felaket: "#4a4f57",
};

const EFEKT: Record<Duygu, string> = {
  gergin: "duman",
  komik: "baloncuk",
  zafer: "konfeti",
  felaket: "yagmur",
};

export function SahneGorseli({ duygu, zaman, emojiler, ad }: { duygu: Duygu; zaman: Zaman; emojiler: string[]; ad: string }) {
  const [ust, alt] = GOKYUZU[zaman][duygu];
  const kimlik = `g-${zaman}-${duygu}`;
  return (
    <figure className={`sahne-gorseli efekt-${EFEKT[duygu]}`} aria-label={`Sahne: ${ad}`}>
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={kimlik} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={ust} />
            <stop offset="1" stopColor={alt} />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill={`url(#${kimlik})`} />
        {zaman === "gece" ? (
          <>
            <circle cx="262" cy="34" r="14" fill="#f4f1de" opacity="0.9" />
            {[30, 70, 120, 170, 210, 300, 150, 90].map((x, i) => (
              <circle key={i} cx={x} cy={14 + ((i * 37) % 60)} r="1.4" fill="#fff" opacity="0.8" />
            ))}
          </>
        ) : (
          <circle cx="262" cy="36" r="18" fill="#fff3b0" opacity="0.9" />
        )}
        <path d="M0 120 Q 60 95 120 115 T 240 108 T 320 112 V180 H0Z" fill={ZEMIN[duygu]} opacity="0.75" />
        <path d="M0 140 H320 V180 H0Z" fill="#00000022" />
        <path d="M0 160 H320" stroke="#ffffff66" strokeWidth="2" strokeDasharray="14 10" />
      </svg>
      <div className="sahne-emojiler">
        {emojiler.map((e, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.3}s` }}>{e}</span>
        ))}
      </div>
      <div className="sahne-efekt" />
      <figcaption>{ad}</figcaption>
    </figure>
  );
}

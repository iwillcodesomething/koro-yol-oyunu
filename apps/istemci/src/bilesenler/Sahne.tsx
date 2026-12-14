/**
 * Sahne çizimleri. Her biri 320×180 bir kart; kalın çizgi, düz renk, gece paleti.
 * İçerikteki "resim" etiketi buradaki anahtarlardan biri olmak zorunda (içerik denetimi bakar).
 * Yeni bir yer için: buraya çizim, motor/icerik.ts SAHNE_RESIMLERI'ne etiket.
 */
import type { ReactNode } from "react";

const M = "#1d1726"; // mürekkep
const C = { stroke: M, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Gok({ id, ust, alt }: { id: string; ust: string; alt: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`gok-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={ust} />
          <stop offset="1" stopColor={alt} />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#gok-${id})`} />
    </>
  );
}

function Yildizlar({ n = 9, tohum = 1 }: { n?: number; tohum?: number }) {
  const y: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const x = (i * 97 + tohum * 41) % 310;
    const yy = (i * 53 + tohum * 29) % 70;
    y.push(<circle key={i} className={`yildiz y${i % 3}`} cx={x + 5} cy={yy + 6} r={i % 3 === 0 ? 2 : 1.3} fill="#fff3dc" />);
  }
  return <g>{y}</g>;
}

function Ay({ x, y, r = 16 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#fff3dc" {...C} />
      <circle cx={x + r * 0.45} cy={y - r * 0.25} r={r * 0.8} fill="#2a2140" />
    </g>
  );
}

/** Önden otobüs: tanışmada ve seferin başında. */
function OtobusOnden({ yazi = "YOL HİKÂYESİ" }: { yazi?: string }) {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Gece yolunda otobüs">
      <Gok id="on" ust="#1b1530" alt="#3d2c5c" />
      <Yildizlar n={12} tohum={3} />
      <Ay x={270} y={34} />
      <path d="M0 150 L320 150 L320 180 L0 180 Z" fill="#141019" />
      <path d="M150 150 L170 150 L210 180 L110 180 Z" fill="#2b2238" />
      <g className="farlar">
        <path d="M86 150 L0 180 L0 168 Z" fill="#ffe9a6" opacity="0.18" />
        <path d="M234 150 L320 180 L320 168 Z" fill="#ffe9a6" opacity="0.18" />
      </g>
      <rect x="80" y="40" width="160" height="112" rx="18" fill="#ffc83d" {...C} />
      <rect x="92" y="48" width="136" height="20" rx="5" fill="#120e18" {...C} />
      <text x="160" y="63" textAnchor="middle" className="led-yazi" fontSize="12" fill="#ff8a3d">
        {yazi}
      </text>
      <rect x="92" y="74" width="136" height="44" rx="8" fill="#6db8ff" {...C} />
      <path d="M100 112 L130 80 M140 112 L170 80" stroke="#ffffff" strokeWidth="4" opacity="0.5" strokeLinecap="round" />
      <circle cx="108" cy="134" r="9" fill="#fff3dc" {...C} className="far" />
      <circle cx="212" cy="134" r="9" fill="#fff3dc" {...C} className="far" />
      <rect x="138" y="128" width="44" height="12" rx="3" fill="#fbf6ee" {...C} />
      <text x="160" y="137.5" textAnchor="middle" fontSize="8" fontWeight="700" fill={M}>
        34 KORO 34
      </text>
      <rect x="86" y="150" width="22" height="12" rx="4" fill={M} />
      <rect x="212" y="150" width="22" height="12" rx="4" fill={M} />
      <path d="M80 84 L70 84 L70 104" fill="none" {...C} />
      <path d="M240 84 L250 84 L250 104" fill="none" {...C} />
    </svg>
  );
}

function OtobusIci() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Otobüsün içi, gece">
      <rect width="320" height="180" fill="#2a2140" />
      <path d="M0 0 L320 0 L240 60 L80 60 Z" fill="#3d3354" {...C} />
      {[0, 1, 2].map((i) => (
        <circle key={i} className="tavan-isik" cx={120 + i * 40} cy={36 - i * 4} r={4 - i} fill="#ffe9a6" />
      ))}
      <path d="M0 20 L80 60 L80 120 L0 150 Z" fill="#221c2e" {...C} />
      <path d="M320 20 L240 60 L240 120 L320 150 Z" fill="#221c2e" {...C} />
      <path d="M8 40 L66 66 L66 104 L8 124 Z" fill="#1b1530" {...C} />
      <path d="M312 40 L254 66 L254 104 L312 124 Z" fill="#1b1530" {...C} />
      <circle cx="40" cy="70" r="8" fill="#fff3dc" />
      <circle cx="44" cy="68" r="7" fill="#1b1530" />
      <path d="M80 120 L240 120 L320 180 L0 180 Z" fill="#4a3d63" {...C} />
      <path d="M150 120 L170 120 L190 180 L130 180 Z" fill="#b8373b" />
      {(
        [
          [30, 128, 70],
          [60, 112, 52],
          [86, 100, 38],
        ] as const
      ).map(([x, y, w], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={w * 0.9} rx="10" fill="#4c8dff" {...C} />
          <rect x={320 - x - w} y={y} width={w} height={w * 0.9} rx="10" fill="#4c8dff" {...C} />
        </g>
      ))}
      <circle cx="78" cy="118" r="11" fill="#e8b38a" {...C} />
      <path d="M68 114 Q78 100 88 114" fill="#3b2a1f" {...C} />
      <circle cx="248" cy="118" r="11" fill="#c98a5e" {...C} />
      <path d="M237 116 Q248 104 259 116 L259 112 Q248 98 237 112 Z" fill="#1d1726" />
      <path d="M232 92 q6 -10 12 0 q6 -10 12 0" fill="none" stroke="#fff3dc" strokeWidth="2.5" className="zzz" />
    </svg>
  );
}

function Yol() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Gece yolu">
      <Gok id="yol" ust="#120f22" alt="#4a2f5e" />
      <Yildizlar n={14} tohum={5} />
      <Ay x={60} y={36} r={14} />
      <path d="M0 108 Q60 80 120 100 Q180 70 240 96 Q290 84 320 98 L320 120 L0 120 Z" fill="#2b2140" {...C} />
      <path d="M0 120 L320 120 L320 180 L0 180 Z" fill="#17131f" />
      <path d="M150 112 L170 112 L260 180 L60 180 Z" fill="#3d3354" {...C} />
      <g className="serit-cizgi">
        <path d="M159 118 L161 118 L162 126 L158 126 Z" fill="#ffc83d" />
        <path d="M158 134 L162 134 L164 148 L156 148 Z" fill="#ffc83d" />
        <path d="M156 158 L164 158 L167 178 L153 178 Z" fill="#ffc83d" />
      </g>
      <rect x="226" y="98" width="6" height="30" fill="#aba3bc" {...C} />
      <rect x="200" y="82" width="58" height="22" rx="4" fill="#2fd38e" {...C} />
      <text x="229" y="97" textAnchor="middle" fontSize="10" fontWeight="800" fill={M}>
        ??? KM
      </text>
      <circle cx="152" cy="110" r="2.5" fill="#ff5a5f" className="stop" />
      <circle cx="168" cy="110" r="2.5" fill="#ff5a5f" className="stop" />
    </svg>
  );
}

function Mola() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Mola yeri">
      <Gok id="mola" ust="#1b1530" alt="#3a2a55" />
      <Yildizlar n={8} tohum={7} />
      <rect x="40" y="56" width="200" height="88" fill="#ff7ac8" {...C} />
      <path d="M30 56 L250 56 L236 36 L44 36 Z" fill="#b4447f" {...C} />
      <rect x="96" y="20" width="88" height="22" rx="4" fill="#120e18" {...C} />
      <text x="140" y="36" textAnchor="middle" className="led-yazi" fontSize="13" fill="#2fd38e">
        MOLA
      </text>
      <rect x="60" y="74" width="54" height="40" fill="#ffe9a6" {...C} />
      <rect x="166" y="74" width="54" height="40" fill="#ffe9a6" {...C} />
      <rect x="124" y="90" width="32" height="54" fill="#3d3354" {...C} />
      <path d="M40 66 Q90 80 140 66 Q190 80 240 66" fill="none" stroke={M} strokeWidth="2" />
      {[60, 90, 120, 160, 190, 220].map((x, i) => (
        <circle key={x} className={`ampul a${i % 3}`} cx={x} cy={i % 2 ? 74 : 72} r="4" fill={["#ffc83d", "#ff5a5f", "#2fd38e"][i % 3]} {...C} strokeWidth={2} />
      ))}
      <path d="M0 144 L320 144 L320 180 L0 180 Z" fill="#221c2e" />
      <rect x="244" y="120" width="64" height="8" rx="2" fill="#b88a12" {...C} />
      <path d="M252 128 L248 160 M300 128 L304 160" {...C} />
      <g>
        <path d="M262 102 L266 120 L278 120 L282 102 Z" fill="#ffe9e0" opacity="0.9" {...C} strokeWidth={2.5} />
        <rect x="264" y="108" width="16" height="10" fill="#c0392b" />
        <path d="M268 96 q3 -6 0 -12 M276 96 q3 -6 0 -12" fill="none" stroke="#fff3dc" strokeWidth="2" className="buhar" />
      </g>
    </svg>
  );
}

function Benzinlik() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Benzinlik">
      <Gok id="benz" ust="#120f22" alt="#2d2448" />
      <Yildizlar n={10} tohum={11} />
      <rect x="30" y="40" width="260" height="22" fill="#ff5a5f" {...C} />
      <rect x="44" y="62" width="10" height="84" fill="#aba3bc" {...C} />
      <rect x="266" y="62" width="10" height="84" fill="#aba3bc" {...C} />
      <path d="M40 62 L280 62 L270 74 L50 74 Z" fill="#fff3dc" opacity="0.25" />
      <rect x="120" y="92" width="34" height="54" rx="4" fill="#ffc83d" {...C} />
      <rect x="127" y="100" width="20" height="14" fill="#120e18" {...C} strokeWidth={2} />
      <text x="137" y="111" textAnchor="middle" fontSize="8" fill="#2fd38e" className="led-yazi">
        0,00
      </text>
      <path d="M154 104 Q170 104 170 120 L170 132" fill="none" {...C} />
      <rect x="164" y="130" width="12" height="8" rx="2" fill={M} />
      <path d="M0 146 L320 146 L320 180 L0 180 Z" fill="#221c2e" />
      <rect x="196" y="92" width="110" height="56" rx="12" fill="#4c8dff" {...C} />
      <rect x="206" y="100" width="22" height="18" rx="3" fill="#6db8ff" {...C} strokeWidth={2} />
      <rect x="234" y="100" width="22" height="18" rx="3" fill="#6db8ff" {...C} strokeWidth={2} />
      <rect x="262" y="100" width="22" height="18" rx="3" fill="#6db8ff" {...C} strokeWidth={2} />
      <circle cx="220" cy="148" r="9" fill={M} />
      <circle cx="286" cy="148" r="9" fill={M} />
      <text x="160" y="56" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff3dc" letterSpacing="3">
        AKARYAKIT
      </text>
    </svg>
  );
}

function Otel() {
  const pencereler: ReactNode[] = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const yanik = (r * 4 + c) % 3 !== 1;
      pencereler.push(
        <rect key={`${r}${c}`} x={110 + c * 26} y={46 + r * 24} width="16" height="14" fill={yanik ? "#ffe9a6" : "#2a2140"} {...C} strokeWidth={2} className={r === 1 && c === 2 ? "titrek" : undefined} />,
      );
    }
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Otel">
      <Gok id="otel" ust="#141029" alt="#3a2a55" />
      <Yildizlar n={12} tohum={13} />
      <Ay x={272} y={36} r={13} />
      <rect x="100" y="34" width="120" height="120" fill="#4a3d63" {...C} />
      {pencereler}
      <rect x="146" y="134" width="28" height="20" fill="#ffc83d" {...C} />
      <rect x="226" y="40" width="22" height="96" rx="4" fill="#120e18" {...C} />
      {["O", "T", "E", "L"].map((h, i) => (
        <text key={h} x="237" y={62 + i * 20} textAnchor="middle" fontSize="15" fontWeight="900" fill="#ff7ac8" className={i === 2 ? "sonen" : "led-yazi"}>
          {h}
        </text>
      ))}
      <path d="M0 154 L320 154 L320 180 L0 180 Z" fill="#221c2e" />
      <rect x="20" y="118" width="16" height="36" fill="#1b8f5d" {...C} />
      <circle cx="28" cy="110" r="18" fill="#2fd38e" {...C} />
      <rect x="276" y="128" width="30" height="26" rx="4" fill="#ff5a5f" {...C} />
      <path d="M284 128 L284 120 L298 120 L298 128" fill="none" {...C} />
    </svg>
  );
}

function Prova() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Prova odası">
      <rect width="320" height="180" fill="#2f2741" />
      <rect x="0" y="0" width="320" height="110" fill="#3d3354" />
      <rect x="20" y="20" width="120" height="70" fill="#fbf6ee" {...C} />
      {[34, 44, 54, 64, 74].map((y) => (
        <path key={y} d={`M28 ${y} L132 ${y}`} stroke={M} strokeWidth="1.5" />
      ))}
      <ellipse cx="54" cy="69" rx="6" ry="4.5" fill={M} transform="rotate(-20 54 69)" />
      <path d="M59 67 L59 40" stroke={M} strokeWidth="2.5" />
      <ellipse cx="84" cy="54" rx="6" ry="4.5" fill={M} transform="rotate(-20 84 54)" />
      <path d="M89 52 L89 28 L112 34 L112 58" fill="none" stroke={M} strokeWidth="2.5" />
      <ellipse cx="107" cy="60" rx="6" ry="4.5" fill={M} transform="rotate(-20 107 60)" />
      <path d="M0 110 L320 110 L320 180 L0 180 Z" fill="#6b4a2e" {...C} />
      <rect x="168" y="62" width="130" height="58" rx="6" fill={M} {...C} />
      <rect x="174" y="92" width="118" height="22" fill="#fbf6ee" {...C} strokeWidth={2} />
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={`M${184 + i * 10} 92 L${184 + i * 10} 114`} stroke={M} strokeWidth="1.5" />
      ))}
      {[0, 1, 2, 4, 5, 7, 8, 9].map((i) => (
        <rect key={i} x={181 + i * 10} y="92" width="6" height="13" fill={M} />
      ))}
      <path d="M60 180 L80 128 L100 180" fill="none" {...C} strokeWidth={4} />
      <rect x="62" y="112" width="36" height="22" rx="3" fill="#ffc83d" {...C} />
      <g className="nota-ucan">
        <path d="M150 60 l0 -18 l10 3" fill="none" stroke="#ffc83d" strokeWidth="3" strokeLinecap="round" />
        <circle cx="147" cy="60" r="4" fill="#ffc83d" />
      </g>
    </svg>
  );
}

function SahneCizim() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Konser sahnesi">
      <rect width="320" height="180" fill="#120e18" />
      <path d="M0 0 L60 0 Q40 70 60 150 L0 150 Z" fill="#b8373b" {...C} />
      <path d="M320 0 L260 0 Q280 70 260 150 L320 150 Z" fill="#b8373b" {...C} />
      <path d="M0 0 L320 0 L320 22 Q160 40 0 22 Z" fill="#ff5a5f" {...C} />
      <path className="isik-huzme" d="M150 0 L170 0 L220 150 L100 150 Z" fill="#ffe9a6" opacity="0.22" />
      <path d="M0 150 L320 150 L320 180 L0 180 Z" fill="#6b4a2e" {...C} />
      <ellipse cx="160" cy="150" rx="62" ry="10" fill="#ffe9a6" opacity="0.35" />
      <path d="M160 150 L160 96" {...C} strokeWidth={4} />
      <path d="M146 150 L174 150" {...C} strokeWidth={4} />
      <rect x="152" y="80" width="16" height="22" rx="8" fill="#aba3bc" {...C} />
      {[40, 70, 100, 220, 250, 280].map((x, i) => (
        <circle key={x} cx={x} cy={172 + (i % 2) * 2} r="12" fill="#1d1726" stroke="#3d3354" strokeWidth="2" />
      ))}
      <g className="alkis">
        <path d="M70 160 l-6 -8 M74 158 l2 -10" stroke="#fff3dc" strokeWidth="2" strokeLinecap="round" />
        <path d="M252 160 l-4 -10 M256 158 l6 -8" stroke="#fff3dc" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function Yemek() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Yemek masası">
      <rect width="320" height="180" fill="#2f2741" />
      <rect x="18" y="12" width="66" height="44" rx="4" fill="#1b1530" {...C} />
      <path d="M51 12 L51 56 M18 34 L84 34" stroke={M} strokeWidth="3" />
      <circle cx="70" cy="22" r="5" fill="#fff3dc" />
      <path d="M200 0 L200 18" {...C} />
      <path d="M180 34 Q200 10 220 34 Z" fill="#ffc83d" {...C} />
      <ellipse cx="200" cy="40" rx="30" ry="8" fill="#ffe9a6" opacity="0.25" className="isik-huzme" />
      <path d="M0 70 L320 70 L320 180 L0 180 Z" fill="#ff5a5f" {...C} />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M${i * 40} 70 L${i * 40 - 20} 180`} stroke="#fbf6ee" strokeWidth="6" opacity="0.5" />
      ))}
      <ellipse cx="160" cy="120" rx="70" ry="30" fill="#fbf6ee" {...C} />
      <ellipse cx="160" cy="116" rx="52" ry="20" fill="#ffc83d" {...C} />
      {[130, 148, 166, 184].map((x, i) => (
        <rect key={x} x={x} y={106 + (i % 2) * 4} width="14" height="10" rx="3" fill="#8a4b26" {...C} strokeWidth={2} />
      ))}
      <path d="M128 100 q32 -12 64 0" fill="none" stroke="#2fd38e" strokeWidth="4" strokeLinecap="round" />
      <rect x="40" y="86" width="28" height="44" rx="4" fill="#fbf6ee" {...C} />
      <rect x="40" y="86" width="28" height="12" fill="#e6e0d4" />
      <rect x="252" y="86" width="28" height="44" rx="4" fill="#fbf6ee" {...C} />
      <rect x="252" y="86" width="28" height="12" fill="#e6e0d4" />
      <path d="M224 150 l30 -26 M232 154 l30 -26" {...C} />
      <path d="M150 92 q4 -10 0 -20 M170 92 q4 -10 0 -20" fill="none" stroke="#aba3bc" strokeWidth="3" className="buhar" strokeLinecap="round" />
    </svg>
  );
}

function Sehir() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Şehir">
      <Gok id="sehir" ust="#141029" alt="#5a3460" />
      <Yildizlar n={10} tohum={17} />
      <Ay x={40} y={34} r={13} />
      {[
        [20, 80, 36, "#4a3d63"],
        [54, 60, 30, "#3d3354"],
        [86, 92, 40, "#4a3d63"],
        [180, 70, 34, "#3d3354"],
        [216, 50, 28, "#4a3d63"],
        [246, 84, 52, "#3d3354"],
      ].map(([x, y, w, f]) => (
        <g key={x as number}>
          <rect x={x as number} y={y as number} width={w as number} height={150 - (y as number)} fill={f as string} {...C} />
          {Array.from({ length: Math.floor((150 - (y as number)) / 18) }, (_, i) => (
            <rect key={i} x={(x as number) + 7} y={(y as number) + 8 + i * 18} width={(w as number) - 14} height="6" fill={i % 3 ? "#ffe9a6" : "#2a2140"} />
          ))}
        </g>
      ))}
      <path d="M130 150 L130 70 Q150 44 170 70 L170 150 Z" fill="#4c8dff" {...C} />
      <path d="M150 44 L150 30" {...C} />
      <circle cx="150" cy="27" r="3" fill="#ffc83d" />
      <path d="M126 150 L126 80 L120 80 M174 150 L174 80 L180 80" fill="none" {...C} />
      <path d="M0 150 L320 150 L320 180 L0 180 Z" fill="#221c2e" />
      <path d="M0 160 Q80 150 160 160 Q240 170 320 160" fill="none" stroke="#4c8dff" strokeWidth="3" opacity="0.6" />
    </svg>
  );
}

function Doga() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Göl kenarı, ateş">
      <Gok id="doga" ust="#101a2e" alt="#2c3e5a" />
      <Yildizlar n={16} tohum={19} />
      <Ay x={250} y={30} r={14} />
      <path d="M0 110 L60 50 L110 100 L160 40 L230 110 L280 70 L320 104 L320 120 L0 120 Z" fill="#2c5bb8" {...C} />
      <path d="M150 52 L160 40 L172 54 L164 50 L158 56 Z" fill="#fbf6ee" />
      <path d="M0 120 L320 120 L320 180 L0 180 Z" fill="#1b8f5d" {...C} />
      <ellipse cx="90" cy="150" rx="80" ry="16" fill="#4c8dff" {...C} />
      <path d="M60 148 L80 148 M100 154 L124 154" stroke="#fff3dc" strokeWidth="2" opacity="0.6" strokeLinecap="round" />
      {[210, 244, 290].map((x, i) => (
        <g key={x}>
          <path d={`M${x} ${130 - i * 6} L${x - 18} ${160} L${x + 18} 160 Z`} fill="#2fd38e" {...C} />
          <rect x={x - 3} y="160" width="6" height="10" fill="#6b4a2e" />
        </g>
      ))}
      <g className="ates">
        <path d="M176 166 Q170 150 180 138 Q182 150 190 146 Q196 156 188 166 Z" fill="#ff8a3d" {...C} strokeWidth={2.5} />
        <path d="M180 166 Q178 156 184 150 Q188 158 186 166 Z" fill="#ffc83d" />
      </g>
      <path d="M168 168 L198 162 M168 162 L198 168" stroke="#6b4a2e" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Kar() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Karlı dağ yolu">
      <Gok id="kar" ust="#1b2340" alt="#5a6a8c" />
      <path d="M0 120 L70 50 L120 96 L190 30 L260 100 L320 70 L320 140 L0 140 Z" fill="#aba3bc" {...C} />
      <path d="M60 60 L70 50 L82 62 L74 60 L66 66 Z M180 40 L190 30 L204 44 L194 40 L186 48 Z" fill="#fbf6ee" />
      <path d="M0 136 L320 136 L320 180 L0 180 Z" fill="#fbf6ee" {...C} />
      <path d="M100 180 L160 136 L190 136 L170 180 Z" fill="#d8d2e3" />
      <rect x="190" y="112" width="100" height="38" rx="10" fill="#ffc83d" {...C} />
      <path d="M190 116 Q240 104 290 116 L290 112 Q240 98 190 112 Z" fill="#fbf6ee" {...C} strokeWidth={2} />
      {[200, 226, 252].map((x) => (
        <rect key={x} x={x} y="120" width="20" height="14" rx="3" fill="#6db8ff" {...C} strokeWidth={2} />
      ))}
      <circle cx="210" cy="150" r="8" fill={M} />
      <circle cx="272" cy="150" r="8" fill={M} />
      <g className="kar-yagis">
        {Array.from({ length: 22 }, (_, i) => (
          <circle key={i} cx={(i * 71) % 320} cy={(i * 37) % 130} r={i % 4 === 0 ? 2.6 : 1.6} fill="#fff" />
        ))}
      </g>
    </svg>
  );
}

function Pazar() {
  const tezgah = (x: number, renk: string, meyve: string) => (
    <g key={x}>
      <path d={`M${x} 60 L${x + 90} 60 L${x + 96} 82 L${x - 6} 82 Z`} fill={renk} {...C} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${x + 6 + i * 24} 60 L${x + i * 24} 82 L${x + 12 + i * 24} 82 L${x + 18 + i * 24} 60 Z`} fill="#fbf6ee" />
      ))}
      <path d={`M${x} 82 L${x} 150 M${x + 90} 82 L${x + 90} 150`} {...C} />
      <rect x={x - 4} y="112" width="98" height="20" fill="#b88a12" {...C} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={x + 8 + i * 15} cy={108 - (i % 2) * 3} r="7" fill={meyve} {...C} strokeWidth={2} />
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Pazar yeri">
      <Gok id="pazar" ust="#3d6fb8" alt="#ffb36b" />
      <circle cx="270" cy="34" r="18" fill="#ffc83d" {...C} />
      {tezgah(18, "#ff5a5f", "#ff8a3d")}
      {tezgah(124, "#2fd38e", "#ff5a5f")}
      {tezgah(230, "#4c8dff", "#ffc83d")}
      <path d="M0 150 L320 150 L320 180 L0 180 Z" fill="#6b4a2e" {...C} />
      <rect x="140" y="20" width="60" height="18" rx="4" fill="#fbf6ee" {...C} />
      <text x="170" y="33" textAnchor="middle" fontSize="10" fontWeight="900" fill={M}>
        TAZE!
      </text>
    </svg>
  );
}

function Kursu() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Kürsü">
      <rect width="320" height="180" fill="#120e18" />
      <path className="isik-huzme" d="M140 0 L180 0 L240 180 L80 180 Z" fill="#ffe9a6" opacity="0.2" />
      <path d="M0 150 L320 150 L320 180 L0 180 Z" fill="#3d3354" />
      <path d="M110 150 L124 82 L196 82 L210 150 Z" fill="#b8373b" {...C} />
      <rect x="114" y="72" width="92" height="14" rx="3" fill="#ff5a5f" {...C} />
      <circle cx="160" cy="112" r="16" fill="#ffc83d" {...C} />
      <path d="M152 112 L158 118 L170 104" fill="none" {...C} />
      <path d="M160 72 L160 50 Q160 40 170 38" fill="none" {...C} />
      <rect x="166" y="30" width="12" height="16" rx="6" fill="#aba3bc" {...C} transform="rotate(30 172 38)" />
      <g className="alkis">
        <path d="M40 120 l10 -6 M40 132 l12 0 M40 144 l10 6" stroke="#fff3dc" strokeWidth="3" strokeLinecap="round" />
        <path d="M280 120 l-10 -6 M280 132 l-12 0 M280 144 l-10 6" stroke="#fff3dc" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const CIZIMLER: Record<string, () => ReactNode> = {
  otobus: OtobusIci,
  yol: Yol,
  mola: Mola,
  benzinlik: Benzinlik,
  otel: Otel,
  prova: Prova,
  sahne: SahneCizim,
  yemek: Yemek,
  sehir: Sehir,
  doga: Doga,
  kar: Kar,
  pazar: Pazar,
  kursu: Kursu,
};

/** Sahnenin çizimi. Bilinmeyen etiket gelirse önden otobüs çizer. */
export function SahneResmi({ resim, yazi, kucuk }: { resim: string; yazi?: string; kucuk?: boolean }) {
  const Cizim = CIZIMLER[resim];
  return <div className={`sahne-resmi r-${resim} ${kucuk ? "kucuk" : ""}`}>{Cizim ? <Cizim /> : <OtobusOnden yazi={yazi} />}</div>;
}

export function OtobusResmi({ yazi }: { yazi?: string }) {
  return (
    <div className="sahne-resmi r-onden">
      <OtobusOnden yazi={yazi} />
    </div>
  );
}

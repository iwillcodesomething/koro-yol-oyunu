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

/* ---------- Kalabalık sahneler için küçük parçalar ---------- */

const TENLER = ["#e8b38a", "#c98a5e", "#f2c9a0", "#8a5a3c"];
const SACLAR = ["#3b2a1f", M, "#6b4a2e", "#b88a12"];
const GIYSILER = ["#ffc83d", "#ff5a5f", "#2fd38e", "#4c8dff", "#ff7ac8", "#ff8a3d"];

/** Yuvarlak kafa ve omuzlar, yüz yok. i renkleri seçer; sac={null} saçsız (arkadan bakış, örtü). */
function Kisi({ x, y, r = 10, i = 0, govde, ten, sac, alt }: { x: number; y: number; r?: number; i?: number; govde?: string; ten?: string; sac?: string | null; alt?: number }) {
  const g = r * 1.7;
  const o = y + r * 1.1;
  const a = alt ?? y + r * 3.6;
  const s = sac === null ? null : (sac ?? SACLAR[Math.floor(i / 2) % SACLAR.length]);
  const sw = r < 8 ? 2 : 3;
  return (
    <g>
      <path d={`M${x - g} ${a} L${x - g} ${o + r * 0.8} Q${x - g} ${o} ${x} ${o} Q${x + g} ${o} ${x + g} ${o + r * 0.8} L${x + g} ${a} Z`} fill={govde ?? GIYSILER[i % GIYSILER.length]} {...C} strokeWidth={sw} />
      <circle cx={x} cy={y} r={r} fill={ten ?? TENLER[i % TENLER.length]} {...C} strokeWidth={sw} />
      {s && <path d={`M${x - r} ${y - r * 0.1} Q${x} ${y - r * 2} ${x + r} ${y - r * 0.1} Q${x} ${y - r * 0.8} ${x - r} ${y - r * 0.1} Z`} fill={s} {...C} strokeWidth={sw - 0.5} />}
    </g>
  );
}

function Nota({ x, y, renk = "#ffc83d", gecikme = "" }: { x: number; y: number; renk?: string; gecikme?: string }) {
  return (
    <g className={`nota-ucan ${gecikme}`}>
      <path d={`M${x + 3} ${y} l0 -18 l10 3`} fill="none" stroke={renk} strokeWidth="3" strokeLinecap="round" />
      <circle cx={x} cy={y} r="4" fill={renk} />
    </g>
  );
}

/** Otobüsün içi, koridordan arkaya bakış: tavan, yan duvarlar, camlar, zemin. */
function OtobusKabuk() {
  return (
    <>
      <rect width="320" height="180" fill="#2a2140" />
      <path d="M0 0 L320 0 L240 60 L80 60 Z" fill="#3d3354" {...C} />
      {[0, 1, 2].map((i) => (
        <circle key={i} className="tavan-isik" cx={120 + i * 40} cy={36 - i * 4} r={4 - i} fill="#ffe9a6" />
      ))}
      <path d="M0 20 L80 60 L80 120 L0 150 Z" fill="#221c2e" {...C} />
      <path d="M320 20 L240 60 L240 120 L320 150 Z" fill="#221c2e" {...C} />
      <path d="M8 40 L66 66 L66 104 L8 124 Z" fill="#1b1530" {...C} />
      <path d="M312 40 L254 66 L254 104 L312 124 Z" fill="#1b1530" {...C} />
      <path d="M80 120 L240 120 L320 180 L0 180 Z" fill="#4a3d63" {...C} />
      <path d="M150 120 L170 120 L190 180 L130 180 Z" fill="#b8373b" />
    </>
  );
}

/* ---------- Otobüs ---------- */

function Otogar() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Otogar peronu">
      <Gok id="otogar" ust="#141029" alt="#3a2a55" />
      <Yildizlar n={8} tohum={23} />
      <path d="M140 40 L180 40 L214 70 L106 70 Z" fill="#ffe9a6" opacity="0.15" />
      <rect x="-4" y="26" width="328" height="16" fill="#4a3d63" {...C} />
      <rect x="18" y="42" width="8" height="108" fill="#aba3bc" {...C} />
      <rect x="296" y="42" width="8" height="108" fill="#aba3bc" {...C} />
      <rect x="34" y="50" width="36" height="28" rx="4" fill="#120e18" {...C} />
      <text x="52" y="70" textAnchor="middle" className="led-yazi" fontSize="16" fontWeight="900" fill="#ffc83d">
        14
      </text>
      <rect x="100" y="64" width="186" height="74" rx="12" fill="#ffc83d" {...C} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={110 + i * 29} y="74" width="23" height="24" rx="4" fill="#6db8ff" {...C} strokeWidth={2} />
      ))}
      <rect x="258" y="74" width="20" height="54" rx="3" fill="#3d3354" {...C} strokeWidth={2} />
      <rect x="101" y="108" width="157" height="6" fill="#ff8a3d" />
      <circle cx="132" cy="140" r="11" fill={M} />
      <circle cx="248" cy="140" r="11" fill={M} />
      <path d="M0 150 L320 150 L320 180 L0 180 Z" fill="#221c2e" {...C} />
      <rect x="30" y="126" width="58" height="6" rx="2" fill="#b88a12" {...C} />
      <path d="M36 132 L36 150 M82 132 L82 150" {...C} />
      <rect x="50" y="108" width="28" height="18" rx="3" fill="#2c5bb8" {...C} />
      <path d="M57 108 Q64 99 71 108" fill="none" {...C} strokeWidth={2} />
      <ellipse cx="62" cy="120" rx="3" ry="2.2" fill="#fff3dc" />
      <path d="M65 120 L65 113" stroke="#fff3dc" strokeWidth="1.5" />
    </svg>
  );
}

function Bagaj() {
  const cantalar = [
    [64, 92, 40, 44, "#ff5a5f"],
    [106, 86, 34, 50, "#2c5bb8"],
    [142, 98, 46, 38, "#2fd38e"],
    [190, 90, 46, 46, "#ff7ac8"],
  ] as const;
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Açık bagaj bölmesi">
      <Gok id="bagaj" ust="#141029" alt="#3a2a55" />
      <Yildizlar n={6} tohum={29} />
      <rect x="-10" y="20" width="340" height="132" rx="14" fill="#ffc83d" {...C} />
      <rect x="10" y="28" width="300" height="26" rx="6" fill="#6db8ff" {...C} />
      <path d="M85 28 L85 54 M160 28 L160 54 M235 28 L235 54" {...C} />
      <rect x="-9" y="60" width="338" height="6" fill="#ff8a3d" />
      <rect x="58" y="80" width="184" height="58" rx="4" fill="#17131f" {...C} />
      <path d="M58 80 L242 80 L234 48 L66 48 Z" fill="#e0a92a" {...C} />
      {cantalar.map(([x, y, w, h, f]) => (
        <g key={x}>
          <rect x={x} y={y} width={w} height={h} rx="5" fill={f} {...C} />
          <path d={`M${x + w / 2 - 6} ${y} q6 -7 12 0`} fill="none" {...C} strokeWidth={2} />
        </g>
      ))}
      <path d="M0 152 L320 152 L320 180 L0 180 Z" fill="#221c2e" />
      <circle cx="30" cy="152" r="16" fill={M} />
      <circle cx="290" cy="152" r="16" fill={M} />
      <Kisi x={276} y={100} r={10} i={3} alt={152} />
      <rect x="286" y="96" width="16" height="50" rx="3" fill="#120e18" {...C} />
      <path d="M294 96 L294 89 q5 -3 0 -7" fill="none" {...C} strokeWidth={2} />
      <rect x="244" y="128" width="18" height="13" rx="2" fill="#2c5bb8" {...C} strokeWidth={2} />
    </svg>
  );
}

function Koridor() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Otobüs koridorunda ayaktakiler">
      <OtobusKabuk />
      <rect x="112" y="68" width="96" height="30" rx="6" fill="#1b1530" {...C} />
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
      <Kisi x={162} y={82} r={6} i={2} />
      <Kisi x={142} y={96} r={8} i={4} />
      <Kisi x={176} y={116} r={11} i={1} alt={182} />
      <rect x="190" y="138" width="14" height="18" rx="2" fill="#120e18" {...C} strokeWidth={2} />
      <Nota x={112} y={56} />
      <Nota x={214} y={50} gecikme="n2" renk="#ff7ac8" />
    </svg>
  );
}

function ArkaSira() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Arka sıra, uyuyanlar ve cips">
      <rect width="320" height="180" fill="#3d3354" />
      <rect x="16" y="10" width="288" height="74" rx="12" fill="#2a2140" {...C} />
      <Ay x={262} y={34} r={11} />
      {[
        [40, 28],
        [96, 20],
        [150, 38],
        [204, 18],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1.6" fill="#fff3dc" />
      ))}
      <circle cx="152" cy="70" r="3" fill="#ffe9a6" className="far" />
      <circle cx="168" cy="70" r="3" fill="#ffe9a6" className="far" />
      <rect x="0" y="84" width="320" height="54" rx="14" fill="#4c8dff" {...C} />
      {[56, 124, 194, 262].map((x, i) => (
        <g key={x} transform={`rotate(-16 ${x} 128)`}>
          <Kisi x={x} y={104} r={13} i={i + 1} alt={150} />
        </g>
      ))}
      <rect x="0" y="134" width="320" height="26" rx="8" fill="#2c5bb8" {...C} />
      <rect y="160" width="320" height="20" fill="#221c2e" />
      <path d="M148 112 L176 112 L174 138 L150 138 Z" fill="#ff5a5f" {...C} />
      <path d="M150 112 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4" fill="none" {...C} strokeWidth={2} />
      <rect x="290" y="104" width="18" height="32" rx="4" fill="#2fd38e" {...C} />
      <rect x="288" y="98" width="22" height="8" rx="2" fill="#1b8f5d" {...C} strokeWidth={2} />
      <path d="M30 66 q6 -10 12 0 q6 -10 12 0" fill="none" stroke="#fff3dc" strokeWidth="2.5" className="zzz" />
      <path d="M232 66 q6 -10 12 0 q6 -10 12 0" fill="none" stroke="#fff3dc" strokeWidth="2.5" className="zzz n2" />
    </svg>
  );
}

function Sofor() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Şoför koltuğu ve ön cam">
      <Gok id="sofor" ust="#120f22" alt="#4a2f5e" />
      <Yildizlar n={10} tohum={31} />
      <path d="M0 72 Q80 54 160 68 Q240 52 320 66 L320 100 L0 100 Z" fill="#2b2140" />
      <path d="M152 70 L168 70 L250 100 L70 100 Z" fill="#3d3354" />
      <path className="serit-cizgi" d="M159 74 L161 74 L162 80 L158 80 Z M158 86 L162 86 L164 96 L156 96 Z" fill="#ffc83d" />
      <path d="M0 0 L320 0 L320 180 L0 180 Z M22 10 L298 10 L310 98 L10 98 Z" fillRule="evenodd" fill="#2a2140" {...C} />
      <path d="M0 98 L320 98 L320 180 L0 180 Z" fill="#3d3354" {...C} />
      <rect x="236" y="56" width="24" height="38" rx="4" fill="#120e18" {...C} />
      <rect x="240" y="61" width="16" height="26" rx="2" fill="#2fd38e" />
      <path d="M248 82 L248 68 M243 73 L248 67 L253 73" fill="none" stroke={M} strokeWidth="2" strokeLinecap="round" />
      <path d="M40 10 L40 38" fill="none" {...C} strokeWidth={2} />
      <rect x="34" y="38" width="12" height="18" rx="6" fill="#aba3bc" {...C} />
      <rect x="196" y="108" width="62" height="18" rx="3" fill="#120e18" {...C} />
      <text x="227" y="121" textAnchor="middle" className="led-yazi" fontSize="9" fill="#ff8a3d">
        FM 98.4
      </text>
      <path d="M170 84 L182 84 L179 98 L173 98 Z" fill="#c0392b" {...C} strokeWidth={2} />
      <path d="M176 78 q3 -5 0 -10" fill="none" stroke="#fff3dc" strokeWidth="2" className="buhar" />
      <circle cx="122" cy="138" r="34" fill="none" stroke={M} strokeWidth="9" />
      <Kisi x={86} y={128} r={18} govde="#4a3d63" ten="#3b2a1f" sac={null} alt={184} />
    </svg>
  );
}

function Priz() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Koltuğun altındaki tek priz">
      <rect width="320" height="180" fill="#2a2140" />
      {[40, 190].map((x) => (
        <g key={x}>
          <rect x={x} y="10" width="120" height="110" rx="16" fill="#4c8dff" {...C} />
          <rect x={x - 10} y="104" width="140" height="34" rx="10" fill="#2c5bb8" {...C} />
        </g>
      ))}
      <rect x="84" y="18" width="32" height="18" rx="3" fill="#fbf6ee" {...C} strokeWidth={2} />
      <text x="100" y="31.5" textAnchor="middle" fontSize="11" fontWeight="900" fill={M}>
        17
      </text>
      <g transform="rotate(-4 100 70)">
        <rect x="70" y="44" width="60" height="50" fill="#fbf6ee" {...C} strokeWidth={2} />
        {[54, 63, 72, 81].map((y, i) => (
          <path key={y} d={`M76 ${y} L${i < 2 ? 112 : 122} ${y}`} stroke={M} strokeWidth="1.5" />
        ))}
        <path d="M74 54 L116 54" stroke="#ff5a5f" strokeWidth="2" />
      </g>
      <path d="M0 138 L320 138 L320 180 L0 180 Z" fill="#4a3d63" {...C} />
      <rect x="58" y="146" width="32" height="20" rx="3" fill="#fbf6ee" {...C} />
      <circle cx="69" cy="156" r="2" fill={M} />
      <circle cx="79" cy="156" r="2" fill={M} />
      <path d="M74 156 C110 178 140 150 176 160" fill="none" {...C} strokeWidth={4} />
      <rect x="176" y="150" width="76" height="16" rx="4" fill="#fbf6ee" {...C} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <path d={`M${190 + i * 22} 150 Q${196 + i * 22} 130 ${213 + i * 36} 108`} fill="none" {...C} strokeWidth={2.5} />
          <rect x={200 + i * 36} y="64" width="26" height="44" rx="4" fill="#120e18" {...C} />
          <rect x={207 + i * 36} y="82" width="12" height="7" rx="1" fill="none" stroke="#fff3dc" strokeWidth="1.5" />
          <rect x={208.5 + i * 36} y="83.5" width="2.5" height="4" fill="#ff5a5f" className={`canli-nokta a${i}`} />
        </g>
      ))}
    </svg>
  );
}

/* ---------- Dışarısı ---------- */

function Otoyol() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Gece otoyolu, önde kamyon">
      <Gok id="otoyol" ust="#120f22" alt="#3d2c5c" />
      <Yildizlar n={10} tohum={37} />
      <path d="M0 110 L320 110 L320 180 L0 180 Z" fill="#17131f" />
      <path d="M128 104 L192 104 L320 176 L320 180 L0 180 L0 176 Z" fill="#3d3354" {...C} />
      <path d="M150 106 L104 180 M170 106 L216 180" stroke="#ffc83d" strokeWidth="3" strokeDasharray="8 10" className="serit-cizgi" />
      <path d="M0 150 L124 104" stroke="#aba3bc" strokeWidth="4" />
      <rect x="34" y="36" width="6" height="74" fill="#aba3bc" {...C} />
      <rect x="280" y="36" width="6" height="74" fill="#aba3bc" {...C} />
      <rect x="30" y="28" width="260" height="10" fill="#aba3bc" {...C} />
      <rect x="112" y="38" width="96" height="24" rx="3" fill="#120e18" {...C} />
      <text x="160" y="55" textAnchor="middle" className="led-yazi" fontSize="12" fill="#ffc83d">
        120 KM
      </text>
      <rect x="214" y="96" width="62" height="58" rx="3" fill="#fbf6ee" {...C} />
      <path d="M245 98 L245 152" {...C} strokeWidth={2} />
      <rect x="218" y="144" width="8" height="5" fill="#ff5a5f" className="stop" />
      <rect x="264" y="144" width="8" height="5" fill="#ff5a5f" className="stop" />
      <rect x="220" y="154" width="12" height="8" rx="2" fill={M} />
      <rect x="258" y="154" width="12" height="8" rx="2" fill={M} />
    </svg>
  );
}

function KoyYolu() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Köy yolunda traktör ve kazlar">
      <Gok id="koy" ust="#3d6fb8" alt="#ffb36b" />
      <circle cx="46" cy="34" r="16" fill="#ffc83d" {...C} />
      <path d="M0 96 Q70 70 140 90 Q220 64 320 88 L320 120 L0 120 Z" fill="#1b8f5d" {...C} />
      <ellipse cx="290" cy="72" rx="10" ry="26" fill="#2fd38e" {...C} />
      <path d="M0 108 L320 108 L320 180 L0 180 Z" fill="#b88a12" {...C} />
      <path d="M186 108 Q150 128 172 146 Q194 164 160 180 L236 180 Q262 160 238 142 Q214 126 202 108 Z" fill="#8a4b26" {...C} />
      <rect x="150" y="114" width="40" height="16" rx="2" fill="#6b4a2e" {...C} />
      <path d="M152 114 Q170 96 188 114 Z" fill="#ffc83d" {...C} />
      <path d="M165 99 l-2 -6 M175 99 l2 -6" {...C} strokeWidth={2} />
      <circle cx="170" cy="101" r="5" fill="#fbf6ee" {...C} strokeWidth={2} />
      <rect x="192" y="108" width="28" height="20" rx="3" fill="#ff5a5f" {...C} />
      <rect x="196" y="92" width="16" height="16" fill="#6db8ff" {...C} strokeWidth={2} />
      <circle cx="202" cy="132" r="11" fill={M} />
      <circle cx="222" cy="134" r="6" fill={M} />
      {[36, 62, 90, 116].map((x, i) => (
        <g key={x} transform={`translate(${x} ${156 + (i % 2) * 8})`}>
          <path d="M5 -2 Q11 -12 7 -20" fill="none" stroke={M} strokeWidth="8" strokeLinecap="round" />
          <path d="M5 -2 Q11 -12 7 -20" fill="none" stroke="#fbf6ee" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="0" cy="0" rx="10" ry="7" fill="#fbf6ee" {...C} strokeWidth={2.5} />
          <path d="M9 -22 L15 -20 L9 -18 Z" fill="#ff8a3d" />
        </g>
      ))}
    </svg>
  );
}

function Tarla() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Tarla kenarı, tabelasız yol ayrımı">
      <Gok id="tarla" ust="#3d6fb8" alt="#ffb36b" />
      <circle cx="270" cy="38" r="18" fill="#ffc83d" {...C} />
      <path d="M0 100 Q80 80 160 96 Q240 78 320 96 L320 110 L0 110 Z" fill="#1b8f5d" {...C} />
      <path d="M0 104 L320 104 L320 180 L0 180 Z" fill="#2fd38e" {...C} />
      {[-160, -80, 0, 80, 240, 320, 400, 480].map((x) => (
        <path key={x} d={`M${160 + (x - 160) * 0.15} 104 L${x} 180`} stroke="#1b8f5d" strokeWidth="3" />
      ))}
      <path d="M128 180 L156 134 L112 104 L124 104 L162 126 L198 104 L210 104 L168 134 L192 180 Z" fill="#d8b26a" {...C} />
      <rect x="157" y="68" width="6" height="60" fill="#8a4b26" {...C} />
      <path d="M134 72 L160 72 L160 84 L134 84 L128 78 Z" fill="#fbf6ee" {...C} strokeWidth={2.5} />
      <path d="M160 88 L186 88 L192 94 L186 100 L160 100 Z" fill="#fbf6ee" {...C} strokeWidth={2.5} />
      <path d="M0 130 L96 118 M0 144 L96 132 M12 150 L12 120 M48 146 L48 114 M84 142 L84 110" stroke="#8a4b26" strokeWidth="4" strokeLinecap="round" />
      {(
        [
          [40, 160, 16],
          [76, 166, 11],
          [226, 164, 13],
        ] as const
      ).map(([x, y, r]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.75} fill="#ff8a3d" {...C} />
          <path d={`M${x} ${y - r * 0.75} L${x} ${y + r * 0.75}`} stroke={M} strokeWidth="2" />
          <path d={`M${x} ${y - r * 0.75} l2 -6`} {...C} strokeWidth={2.5} />
        </g>
      ))}
      <Kisi x={266} y={114} r={10} i={2} govde="#4c8dff" alt={152} />
      <path d="M251 108 L281 108 L274 99 L258 99 Z" fill="#b88a12" {...C} strokeWidth={2} />
      <path d="M282 126 L292 106" {...C} />
    </svg>
  );
}

function Market() {
  const renkler = ["#ff5a5f", "#4c8dff", "#2fd38e", "#ff7ac8", "#ff8a3d"];
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Benzinlik marketi, rafta son krakerler">
      <rect width="320" height="180" fill="#2f2741" />
      <rect x="40" y="6" width="80" height="6" rx="3" fill="#ffe9a6" className="tavan-isik" />
      <rect x="200" y="6" width="80" height="6" rx="3" fill="#ffe9a6" className="tavan-isik" />
      <rect x="16" y="24" width="160" height="128" fill="#4a3d63" {...C} />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          {r < 2 &&
            Array.from({ length: 9 }, (_, i) => (
              <rect key={i} x={24 + i * 17} y={38 + r * 34} width="13" height="22" rx="2" fill={renkler[(i + r * 2) % 5]} {...C} strokeWidth={2} />
            ))}
          <rect x="16" y={60 + r * 34} width="160" height="6" fill="#aba3bc" {...C} strokeWidth={2} />
        </g>
      ))}
      {[0, 1, 2].map((i) => (
        <rect key={i} x={28 + i * 20} y="108" width="17" height="20" rx="2" fill="#ffc83d" {...C} strokeWidth={2} />
      ))}
      <rect x="210" y="22" width="94" height="22" rx="4" fill="#120e18" {...C} />
      <text x="257" y="38" textAnchor="middle" className="led-yazi" fontSize="12" fill="#2fd38e">
        MARKET
      </text>
      <Kisi x={256} y={74} r={12} i={0} govde="#ff5a5f" alt={110} />
      <rect x="196" y="104" width="124" height="48" fill="#6b4a2e" {...C} />
      <rect x="208" y="88" width="34" height="16" rx="2" fill="#aba3bc" {...C} />
      <rect x="213" y="92" width="16" height="6" fill="#2fd38e" />
      <path d="M282 90 L292 90 L290 104 L284 104 Z" fill="#c0392b" {...C} strokeWidth={2} />
      <path d="M287 84 q3 -5 0 -10" fill="none" stroke="#fff3dc" strokeWidth="2" className="buhar" />
      <rect y="152" width="320" height="28" fill="#221c2e" />
    </svg>
  );
}

function Mutfak() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Lokanta mutfağı, sacda gözleme">
      <rect width="320" height="180" fill="#3d3354" />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M0 ${16 + i * 18} L320 ${16 + i * 18}`} stroke="#4a3d63" strokeWidth="2" />
      ))}
      <path d="M20 12 L160 12" {...C} />
      {[40, 84, 128].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 12 L${x} 26`} {...C} strokeWidth={4} />
          <circle cx={x} cy={38 - i * 2} r={12 - i * 2} fill="#aba3bc" {...C} />
        </g>
      ))}
      <Kisi x={96} y={70} r={13} i={0} govde="#fbf6ee" sac="#ff7ac8" alt={112} />
      <rect x="0" y="108" width="320" height="72" fill="#6b4a2e" {...C} />
      <rect x="26" y="100" width="108" height="10" rx="3" fill="#e8b38a" {...C} strokeWidth={2} />
      {[44, 60, 76].map((x) => (
        <circle key={x} cx={x} cy="95" r="6" fill="#fbf6ee" {...C} strokeWidth={2} />
      ))}
      <rect x="88" y="91" width="44" height="6" rx="3" fill="#e0a92a" {...C} strokeWidth={2} />
      <path d="M168 108 Q214 80 260 108 Z" fill="#120e18" {...C} />
      <path d="M190 97 Q214 85 238 97 Q214 103 190 97 Z" fill="#ffc83d" {...C} strokeWidth={2} />
      <path d="M206 86 q3 -6 0 -12 M222 86 q3 -6 0 -12" fill="none" stroke="#aba3bc" strokeWidth="3" strokeLinecap="round" className="buhar" />
      <rect x="272" y="74" width="38" height="34" rx="4" fill="#aba3bc" {...C} />
      <rect x="268" y="68" width="46" height="8" rx="3" fill="#d8d2e3" {...C} strokeWidth={2} />
      <path d="M284 62 q3 -6 0 -12 M298 62 q3 -6 0 -12" fill="none" stroke="#fff3dc" strokeWidth="2.5" strokeLinecap="round" className="buhar n2" />
    </svg>
  );
}

function Kafeterya() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Mola yeri kafeteryası, çay tepsileri">
      <rect width="320" height="180" fill="#2f2741" />
      <rect x="18" y="14" width="124" height="62" rx="4" fill="#1b1530" {...C} />
      <circle cx="40" cy="28" r="1.6" fill="#fff3dc" />
      <circle cx="112" cy="58" r="1.6" fill="#fff3dc" />
      <circle cx="120" cy="24" r="2" fill="#fff3dc" />
      <path d="M80 14 L80 76 M18 45 L142 45" stroke={M} strokeWidth="3" />
      <rect x="164" y="12" width="132" height="22" rx="4" fill="#120e18" {...C} />
      <text x="230" y="28" textAnchor="middle" className="led-yazi" fontSize="11" fill="#ff7ac8">
        KAFETERYA
      </text>
      <rect x="160" y="90" width="164" height="54" fill="#b4447f" {...C} />
      <rect x="156" y="84" width="168" height="8" fill="#ff7ac8" {...C} />
      <rect x="274" y="56" width="30" height="28" rx="8" fill="#aba3bc" {...C} />
      <rect x="280" y="40" width="18" height="16" rx="5" fill="#aba3bc" {...C} />
      <path d="M274 66 L264 58" {...C} />
      {[176, 222].map((x) => (
        <g key={x}>
          {[0, 1, 2, 3].map((j) => (
            <path key={j} d={`M${x + 3 + j * 9} 66 L${x + 11 + j * 9} 66 L${x + 9 + j * 9} 80 L${x + 5 + j * 9} 80 Z`} fill="#c0392b" {...C} strokeWidth={1.5} />
          ))}
          <rect x={x} y="79" width="42" height="5" rx="2" fill="#aba3bc" {...C} strokeWidth={2} />
        </g>
      ))}
      <rect y="144" width="320" height="36" fill="#221c2e" />
      <Kisi x={84} y={98} r={15} govde="#4a3d63" ten="#3b2a1f" sac={null} alt={128} />
      <rect x="24" y="126" width="120" height="8" rx="2" fill="#b88a12" {...C} />
      <path d="M36 134 L36 172 M132 134 L132 172" {...C} />
      <path d="M114 112 L124 112 L122 126 L116 126 Z" fill="#c0392b" {...C} strokeWidth={2} />
      <path d="M119 106 q3 -5 0 -10" fill="none" stroke="#fff3dc" strokeWidth="2" className="buhar" />
    </svg>
  );
}

function Otopark() {
  const otobus = (x: number) => (
    <g key={x}>
      <rect x={x} y="54" width="104" height="88" rx="14" fill="#fbf6ee" {...C} />
      <rect x={x + 10} y="62" width="84" height="16" rx="4" fill="#120e18" {...C} strokeWidth={2} />
      <text x={x + 52} y="74" textAnchor="middle" className="led-yazi" fontSize="10" fill="#ff8a3d">
        TUR
      </text>
      <rect x={x + 10} y="84" width="84" height="34" rx="6" fill="#6db8ff" {...C} />
      <path d={`M${x + 18} 112 L${x + 40} 88`} stroke="#ffffff" strokeWidth="4" opacity="0.5" strokeLinecap="round" />
      <circle cx={x + 18} cy="128" r="6" fill="#ffe9a6" {...C} strokeWidth={2} />
      <circle cx={x + 86} cy="128" r="6" fill="#ffe9a6" {...C} strokeWidth={2} />
      <rect x={x + 8} y="142" width="18" height="10" rx="3" fill={M} />
      <rect x={x + 78} y="142" width="18" height="10" rx="3" fill={M} />
    </g>
  );
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Otoparkta iki aynı otobüs">
      <Gok id="otopark" ust="#141029" alt="#3a2a55" />
      <Yildizlar n={10} tohum={41} />
      <path d="M0 146 L320 146 L320 180 L0 180 Z" fill="#221c2e" />
      {[22, 160, 298].map((x) => (
        <path key={x} d={`M${x} 146 L${x - 12} 180`} stroke="#fbf6ee" strokeWidth="3" opacity="0.5" />
      ))}
      <path d="M160 22 L128 146 L192 146 Z" fill="#ffe9a6" opacity="0.15" />
      <rect x="157" y="20" width="6" height="126" fill="#aba3bc" {...C} />
      <path d="M150 20 L170 20 L166 13 L154 13 Z" fill="#4a3d63" {...C} strokeWidth={2} />
      {otobus(36)}
      {otobus(180)}
    </svg>
  );
}

/* ---------- Sahne tarafı ---------- */

function Kulis() {
  const ampuller: [number, number][] = [];
  for (let i = 0; i < 9; i++) ampuller.push([96 + i * 16, 13]);
  for (let i = 0; i < 5; i++) ampuller.push([83, 28 + i * 18], [237, 28 + i * 18]);
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Kulis aynası">
      <rect width="320" height="180" fill="#2f2741" />
      <rect width="320" height="118" fill="#3d3354" />
      <rect x="90" y="20" width="140" height="86" rx="6" fill="#2c5bb8" {...C} />
      <path d="M104 100 L150 26 M126 100 L172 26" stroke="#ffffff" strokeWidth="6" opacity="0.2" />
      <Kisi x={168} y={58} r={13} i={1} govde="#120e18" alt={106} />
      <path d="M160 76 L168 80 L160 84 Z M176 76 L168 80 L176 84 Z" fill="#fbf6ee" />
      {ampuller.map(([x, y], i) => (
        <circle key={i} className={`ampul a${i % 3}`} cx={x} cy={y} r="5" fill="#ffe9a6" {...C} strokeWidth={2} />
      ))}
      <rect x="56" y="104" width="208" height="14" fill="#6b4a2e" {...C} />
      <path d="M116 92 L128 98 L116 104 Z M140 92 L128 98 L140 104 Z" fill="#120e18" {...C} strokeWidth={2} />
      <rect x="196" y="84" width="10" height="20" rx="2" fill="#6db8ff" {...C} strokeWidth={2} />
      <g transform="rotate(-6 41 46)">
        <rect x="16" y="28" width="50" height="36" fill="#fbf6ee" {...C} strokeWidth={2} />
        <text x="41" y="43" textAnchor="middle" fontSize="8" fontWeight="900" fill={M}>
          SAHNE
        </text>
        <text x="41" y="56" textAnchor="middle" fontSize="9" fontWeight="900" fill="#ff5a5f">
          5 DK
        </text>
      </g>
      <path d="M252 36 L316 36 M256 36 L256 118 M312 36 L312 118" fill="none" {...C} />
      {[266, 284, 302].map((x) => (
        <g key={x}>
          <path d={`M${x} 36 L${x} 44`} {...C} strokeWidth={2} />
          <rect x={x - 7} y="44" width="14" height="64" rx="3" fill="#1b1530" {...C} strokeWidth={2} />
          <path d={`M${x} 50 L${x} 102`} stroke="#aba3bc" strokeWidth="1.5" />
        </g>
      ))}
    </svg>
  );
}

function Salon() {
  const siralar = [
    [70, 5, 16],
    [96, 7, 22],
    [128, 10, 32],
  ] as const;
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Konser salonu, alkışlayan seyirci">
      <rect width="320" height="180" fill="#120e18" />
      <rect width="320" height="70" fill="#2a2140" />
      <ellipse cx="160" cy="40" rx="70" ry="20" fill="#ffe9a6" opacity="0.12" />
      <path d="M160 0 L160 12" {...C} />
      <path d="M130 12 L190 12 L176 26 L144 26 Z" fill="#ffc83d" {...C} />
      {[146, 160, 174].map((x) => (
        <circle key={x} cx={x} cy="30" r="3" fill="#ffe9a6" className="tavan-isik" />
      ))}
      <rect x="268" y="12" width="40" height="15" rx="2" fill="#1b8f5d" {...C} strokeWidth={2} />
      <text x="288" y="23" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fff3dc">
        ÇIKIŞ
      </text>
      {siralar.map(([y, r, adim], s) => (
        <g key={y}>
          <rect x="-4" y={y - r * 1.6} width="328" height={r * 2.4} rx={r * 0.6} fill="#b8373b" {...C} strokeWidth={r < 8 ? 2 : 3} />
          {Array.from({ length: Math.ceil(320 / adim) }, (_, i) => (
            <Kisi key={i} x={i * adim + (s % 2 ? adim / 2 : adim / 4)} y={y} r={r} i={i + s * 3} alt={s === 2 ? 182 : undefined} />
          ))}
        </g>
      ))}
      <ellipse cx="202" cy="154" rx="26" ry="8" fill="#aba3bc" {...C} />
      {[188, 200, 212].map((x) => (
        <rect key={x} x={x - 4} y="148" width="9" height="7" rx="1" fill="#ffc83d" {...C} strokeWidth={1.5} />
      ))}
      <g className="alkis">
        <path d="M70 110 l-6 -8 M76 108 l2 -10" stroke="#fff3dc" strokeWidth="2" strokeLinecap="round" />
        <path d="M258 110 l-4 -10 M264 108 l6 -8" stroke="#fff3dc" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path d="M0 170 L320 170 L320 180 L0 180 Z" fill="#6b4a2e" {...C} />
    </svg>
  );
}

function Lobi() {
  const anahtarlar: ReactNode[] = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 8; c++) {
      if ((r * 8 + c) % 7 === 3) continue;
      anahtarlar.push(
        <g key={`${r}${c}`}>
          <circle cx={52 + c * 14} cy={28 + r * 13} r="2" fill={M} />
          <rect x={50 + c * 14} y={30 + r * 13} width="4" height="7" rx="1" fill="#ffc83d" />
        </g>,
      );
    }
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Otel lobisi ve resepsiyon">
      <rect width="320" height="180" fill="#4a3d63" />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d={`M${i * 20 + 10} 0 L${i * 20 + 10} 156`} stroke="#3d3354" strokeWidth="6" />
      ))}
      <rect x="40" y="18" width="122" height="60" rx="3" fill="#6b4a2e" {...C} />
      {anahtarlar}
      <Kisi x={110} y={70} r={12} i={2} govde="#120e18" alt={100} />
      <rect y="156" width="320" height="24" fill="#221c2e" />
      <rect x="20" y="98" width="180" height="58" fill="#b8373b" {...C} />
      <rect x="14" y="92" width="192" height="10" rx="2" fill="#6b4a2e" {...C} />
      <text x="110" y="134" textAnchor="middle" fontSize="11" fontWeight="900" fill="#ffc83d" letterSpacing="2">
        RESEPSİYON
      </text>
      <rect x="128" y="83" width="24" height="10" fill="#fbf6ee" {...C} strokeWidth={2} transform="rotate(-8 140 88)" />
      <path d="M166 92 Q176 76 186 92 Z" fill="#ffc83d" {...C} strokeWidth={2} />
      <circle cx="176" cy="78" r="2.5" fill="#ffc83d" {...C} strokeWidth={1.5} />
      <path d="M220 180 L220 160 L240 160 L240 140 L260 140 L260 120 L280 120 L280 100 L300 100 L300 80 L324 80 L324 180 Z" fill="#6b4a2e" {...C} />
      <Kisi x={250} y={124} r={8} i={4} alt={140} />
      <Kisi x={290} y={84} r={8} i={1} alt={100} />
      <path d="M216 132 L312 36" fill="none" {...C} />
      <path d="M236 112 L236 160 M262 86 L262 120 M288 60 L288 100" fill="none" {...C} strokeWidth={2} />
    </svg>
  );
}

/* ---------- Telefon ---------- */

function Telefon() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Çalan telefon">
      <rect width="320" height="180" fill="#2a2140" />
      <rect x="-20" y="40" width="90" height="120" rx="18" fill="#4c8dff" opacity="0.35" />
      <rect x="250" y="40" width="90" height="120" rx="18" fill="#4c8dff" opacity="0.35" />
      <path className="titrek" d="M104 40 q-10 16 0 32 M90 32 q-16 24 0 48 M216 40 q10 16 0 32 M230 32 q16 24 0 48" fill="none" stroke="#ffc83d" strokeWidth="3" strokeLinecap="round" />
      <rect x="122" y="10" width="76" height="152" rx="12" fill="#120e18" {...C} />
      <rect x="128" y="22" width="64" height="124" rx="6" fill="#3d3354" />
      <circle cx="160" cy="56" r="15" fill="#aba3bc" {...C} />
      <circle cx="160" cy="52" r="5" fill="#3d3354" />
      <path d="M150 66 Q160 56 170 66 Z" fill="#3d3354" />
      <rect x="140" y="80" width="40" height="6" rx="3" fill="#fbf6ee" />
      <rect x="146" y="92" width="28" height="4" rx="2" fill="#aba3bc" />
      <circle cx="144" cy="124" r="9" fill="#ff5a5f" {...C} strokeWidth={2} />
      <circle cx="176" cy="124" r="9" fill="#2fd38e" {...C} strokeWidth={2} />
      <path d="M100 180 Q102 142 124 136 L198 148 Q214 158 212 180 Z" fill="#e8b38a" {...C} />
      {[84, 102, 120].map((y) => (
        <rect key={y} x="114" y={y} width="14" height="14" rx="7" fill="#e8b38a" {...C} />
      ))}
    </svg>
  );
}

function CanliYayin() {
  const kafalar = [
    [64, 112],
    [30, 146],
    [92, 162],
    [256, 112],
    [290, 146],
    [228, 162],
  ] as const;
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Telefonda canlı yayın, herkes eğilmiş">
      <rect width="320" height="180" fill="#2a2140" />
      {[60, 160, 260].map((x) => (
        <rect key={x} x={x - 20} y="0" width="40" height="5" rx="2" fill="#ffe9a6" className="tavan-isik" />
      ))}
      {kafalar.map(([x, y], i) => (
        <g key={i} transform={`rotate(${x < 160 ? 14 : -14} ${x} ${y + 30})`}>
          <Kisi x={x} y={y} r={17} i={i} alt={210} />
        </g>
      ))}
      <rect x="118" y="10" width="84" height="152" rx="12" fill="#120e18" {...C} />
      <rect x="124" y="22" width="72" height="128" rx="6" fill="#3a2a55" />
      <rect x="134" y="30" width="52" height="16" rx="8" fill="#ff5a5f" {...C} strokeWidth={2} />
      <circle cx="144" cy="38" r="3" fill="#fff3dc" className="canli-nokta" />
      <text x="166" y="41.5" textAnchor="middle" fontSize="9" fontWeight="900" fill="#fff3dc">
        CANLI
      </text>
      <rect x="152" y="58" width="16" height="26" rx="8" fill="#aba3bc" {...C} />
      <path d="M145 76 Q160 96 175 76 M160 90 L160 98" fill="none" {...C} strokeWidth={2.5} />
      {[10, 18, 26, 14, 22, 12, 8].map((h, i) => (
        <rect key={i} className={`ses-cubuk c${i % 3}`} x={130 + i * 9} y={134 - h} width="6" height={h} rx="2" fill="#2fd38e" />
      ))}
    </svg>
  );
}

/** Bütün koro koridorda ayakta, şefin elleri önde: özel koro sahnesi için. */
function Koro() {
  const siralar = [
    [78, 5, 104, 14, 9],
    [94, 7, 66, 21, 10],
    [116, 10, 26, 34, 9],
  ] as const;
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Bütün koro otobüs koridorunda şarkı söylüyor">
      <OtobusKabuk />
      {siralar.map(([y, r, x0, adim, n], s) => (
        <g key={y}>
          {Array.from({ length: n }, (_, i) => (
            <Kisi key={i} x={x0 + i * adim} y={y} r={r} i={i + s * 2} alt={s === 2 ? 182 : undefined} />
          ))}
        </g>
      ))}
      <Nota x={56} y={44} />
      <Nota x={150} y={58} gecikme="n2" renk="#ff7ac8" />
      <Nota x={252} y={46} gecikme="n3" renk="#2fd38e" />
      <path d="M112 184 L96 142 M208 184 L224 140" stroke={M} strokeWidth="12" strokeLinecap="round" />
      <circle cx="96" cy="140" r="7" fill="#e8b38a" {...C} />
      <circle cx="224" cy="138" r="7" fill="#e8b38a" {...C} />
      <path d="M228 134 L250 112" stroke="#fbf6ee" strokeWidth="3" strokeLinecap="round" />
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
  otogar: Otogar,
  bagaj: Bagaj,
  koridor: Koridor,
  "arka-sira": ArkaSira,
  sofor: Sofor,
  priz: Priz,
  otoyol: Otoyol,
  "koy-yolu": KoyYolu,
  tarla: Tarla,
  market: Market,
  mutfak: Mutfak,
  kafeterya: Kafeterya,
  otopark: Otopark,
  kulis: Kulis,
  salon: Salon,
  lobi: Lobi,
  telefon: Telefon,
  "canli-yayin": CanliYayin,
  koro: Koro,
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

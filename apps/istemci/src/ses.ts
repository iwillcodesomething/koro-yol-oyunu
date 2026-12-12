/**
 * Oyunun sesleri: dosya yok, hepsi WebAudio ile anında üretilir (çevrimdışı, küçük).
 * Ayarlardan kapatılabilir; titreşim de buradan.
 */

type Dalga = OscillatorType;

let baglam: AudioContext | undefined;

function ac(): AudioContext | undefined {
  if (localStorage.getItem("yol-ses") === "kapali") return undefined;
  try {
    baglam ??= new AudioContext();
    if (baglam.state === "suspended") void baglam.resume();
    return baglam;
  } catch {
    return undefined;
  }
}

/** Kullanıcı ilk dokunduğunda ses motorunu uyandırır (tarayıcılar bunu ister). */
export function sesiUyandir() {
  ac();
}

function nota(frekans: number, baslangic: number, sure: number, dalga: Dalga = "square", ses = 0.12, kayma?: number) {
  const b = ac();
  if (!b) return;
  const t = b.currentTime + baslangic;
  const o = b.createOscillator();
  const g = b.createGain();
  o.type = dalga;
  o.frequency.setValueAtTime(frekans, t);
  if (kayma) o.frequency.exponentialRampToValueAtTime(kayma, t + sure);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(ses, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(g).connect(b.destination);
  o.start(t);
  o.stop(t + sure + 0.02);
}

function gurultu(baslangic: number, sure: number, ses = 0.2, alcak = 900) {
  const b = ac();
  if (!b) return;
  const t = b.currentTime + baslangic;
  const tampon = b.createBuffer(1, Math.ceil(b.sampleRate * sure), b.sampleRate);
  const veri = tampon.getChannelData(0);
  for (let i = 0; i < veri.length; i++) veri[i] = (Math.random() * 2 - 1) * (1 - i / veri.length) ** 2;
  const k = b.createBufferSource();
  k.buffer = tampon;
  const f = b.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = alcak;
  const g = b.createGain();
  g.gain.value = ses;
  k.connect(f).connect(g).connect(b.destination);
  k.start(t);
}

export function titret(desen: number | number[] = 15) {
  if (localStorage.getItem("yol-titresim") === "kapali") return;
  navigator.vibrate?.(desen);
}

export const ses = {
  /** Düğmeye dokunma. */
  tik() {
    nota(880, 0, 0.05, "square", 0.05);
    titret(8);
  },
  /** Cevap gönderildi: yukarı kayan ıslık. */
  gonder() {
    nota(420, 0, 0.18, "triangle", 0.14, 1200);
    titret(20);
  },
  /** Oy verildi: damga sesi. */
  damga() {
    gurultu(0, 0.12, 0.35, 500);
    nota(110, 0, 0.12, "sine", 0.3, 60);
    titret([30, 20, 10]);
  },
  /** Son beş saniye. */
  saniye() {
    nota(1320, 0, 0.04, "square", 0.04);
  },
  /** Yeni oyuncu geldi. */
  geldi() {
    nota(660, 0, 0.07, "triangle", 0.1);
    nota(990, 0.07, 0.1, "triangle", 0.1);
  },
  /** Sonuç açılıyor: davul ve arpej. */
  acilis() {
    for (let i = 0; i < 6; i++) gurultu(i * 0.06, 0.05, 0.12, 1800);
    [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.4 + i * 0.08, 0.16, "square", 0.08));
    titret([10, 40, 10, 40, 60]);
  },
  /** Kazanma ya da puan. */
  kazandi() {
    [784, 988, 1175, 1568].forEach((f, i) => nota(f, i * 0.09, 0.22, "square", 0.09));
    nota(392, 0, 0.5, "triangle", 0.12);
    titret([40, 30, 80]);
  },
  /** Otobüs kornası: oyun başlıyor. */
  korna() {
    nota(311, 0, 0.35, "sawtooth", 0.09);
    nota(370, 0, 0.35, "sawtooth", 0.09);
    nota(311, 0.45, 0.55, "sawtooth", 0.09);
    nota(370, 0.45, 0.55, "sawtooth", 0.09);
    titret([200, 100, 300]);
  },
  /** Hata. */
  hata() {
    nota(200, 0, 0.18, "sawtooth", 0.08, 120);
    titret([60, 40, 60]);
  },
};

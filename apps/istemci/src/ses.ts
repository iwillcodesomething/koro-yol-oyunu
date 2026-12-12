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

/**
 * Ses dili: sık dokunuşlar sessiz (yalnız titreşim), önemli anlar iki kanal, en büyük an (final) en gür.
 * Sıralama: dokunuş < onay < sıra uyarısı < açılış < final.
 */
export const ses = {
  /** Ana düğmeye dokunma: yalnız kısa titreşim. */
  tik() {
    titret(8);
  },
  /** Kart çevrildi: kâğıt hışırtısı. */
  kart() {
    gurultu(0, 0.09, 0.12, 2600);
    titret(12);
  },
  /** Hazırım, gördüm: kısa yukarı ıslık. */
  onay() {
    nota(520, 0, 0.12, "triangle", 0.07, 900);
    titret(15);
  },
  /** Oy verildi: damga. */
  damga() {
    gurultu(0, 0.1, 0.25, 500);
    nota(110, 0, 0.12, "sine", 0.22, 60);
    titret([25, 20, 10]);
  },
  /** Son beş saniye. */
  saniye() {
    nota(1320, 0, 0.04, "square", 0.035);
  },
  /** Yeni oyuncu geldi. */
  geldi() {
    nota(660, 0, 0.07, "triangle", 0.07);
    nota(990, 0.07, 0.1, "triangle", 0.07);
  },
  /** Yeni el başlıyor. */
  el() {
    nota(392, 0, 0.12, "triangle", 0.08);
    nota(587, 0.1, 0.18, "triangle", 0.08);
    titret(30);
  },
  /** Sıra bizim takımda: herkesin telefonu aynı anda öter. */
  sira() {
    [659, 880, 659, 880].forEach((f, i) => nota(f, i * 0.09, 0.08, "square", 0.07));
    titret([60, 40, 60]);
  },
  /** Dize sayıldı. */
  gecti() {
    nota(784, 0, 0.1, "triangle", 0.09);
    nota(1175, 0.08, 0.2, "triangle", 0.09);
    titret(25);
  },
  /** Takım yandı: düdük. */
  yandi() {
    nota(330, 0, 0.35, "sawtooth", 0.07, 160);
    titret([80, 40, 80]);
  },
  /** Mırıldanılan şarkı bilindi. */
  bildi() {
    nota(880, 0, 0.06, "square", 0.06);
    nota(1320, 0.05, 0.12, "square", 0.06);
    titret(20);
  },
  /** Açılış öncesi davul (yaklaşık 1,2 saniye). */
  davul() {
    for (let i = 0; i < 14; i++) gurultu(i * 0.085, 0.06, 0.06 + i * 0.008, 1400);
    titret([10, 70, 10, 70, 10, 70, 10, 70, 10]);
  },
  /** İyi bir açılış ya da takım kazandı. */
  acilis() {
    gurultu(0, 0.2, 0.25, 1200);
    [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.05 + i * 0.07, 0.18, "square", 0.07));
    titret([40, 30, 120]);
  },
  /** Kazık ya da ret: sinsi inen notalar. */
  kacti() {
    [622, 554, 494, 415].forEach((f, i) => nota(f, i * 0.12, 0.16, "triangle", 0.09));
    titret([20, 60, 20, 60, 140]);
  },
  /** Oyun başlıyor: otobüs kornası. */
  korna() {
    nota(311, 0, 0.3, "sawtooth", 0.07);
    nota(370, 0, 0.3, "sawtooth", 0.07);
    nota(311, 0.4, 0.5, "sawtooth", 0.07);
    nota(370, 0.4, 0.5, "sawtooth", 0.07);
    titret([200, 100, 300]);
  },
  /** Final: oyunun en büyük sesi. */
  final() {
    for (let i = 0; i < 6; i++) gurultu(i * 0.06, 0.05, 0.12, 1800);
    [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, 0.35 + i * 0.09, 0.22, "square", 0.08));
    nota(262, 0.35, 0.9, "triangle", 0.12);
    titret([40, 30, 40, 30, 200]);
  },
  /** Hata. */
  hata() {
    nota(200, 0, 0.18, "sawtooth", 0.06, 120);
    titret([60, 40, 60]);
  },
};

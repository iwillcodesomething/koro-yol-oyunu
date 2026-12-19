/**
 * Hikâye ağacı taraması: dizi.json'u oyunun kendi kurallarıyla gezer ve şunları bulur:
 * - erişilemeyen sahne, seçenek ve sonlar (koşulu hiçbir yolda tutmayan dallar),
 * - kırık geçişler (bir seçeneğin "sonraki" sahnesi hiçbir oyunda oynanamıyorsa),
 * - çıkmaz durumlar (bir adımda seçilebilecek sahne kalmaması),
 * - açılıp hiçbir işe yaramayan bayraklar (açıldıktan sonra ona bakan sahne ya da son gelemiyorsa),
 * - gizli dileklerin tutması imkânsız olan bayraklar,
 * - koro sahnesine yer kalmayan oyun uzunlukları.
 *
 * İki katman var:
 * 1. Kesin tarama: her oyun uzunluğu için açık bayrak kümeleri (bit maskesi) üzerinden bütün durumlar gezilir.
 *    "Bu oyunda gelmiş sahne bir daha gelmez" kuralı gevşetilir; bu yüzden burada erişilemez çıkan bir dal
 *    gerçek oyunda da kesinlikle erişilemez.
 * 2. Benzetim: gerçek seçim ağırlıklarıyla binlerce rastgele oyun; ne kadar sık görüldüğünü ölçer
 *    (nadir dallar ve kaybolan devam sahneleri için uyarı).
 *
 * Kurallar packages/oda içindeki akışla aynıdır: devam sahnesi aynı bölümde hemen ardından gelir;
 * son yol adımında devamı olan sahne seçilmez; doruktaki bir seçeneğin devamı varsa oyun bir sahne uzar ("bis").
 */
import type { Dizi, Kisilik, Sahne, Son } from "./icerik";
import { bayrakUygula, bolumu, kosulTutar, sahneSec, sonSec, type Bolum, type SecimTuru } from "./hikaye";
import { Rng } from "./rng";

export interface AgacAyari {
  enAz: number;
  enCok: number;
  /** Benzetimde her uzunluk için oyun sayısı. 0 ise benzetim yapılmaz. */
  benzetim?: number;
  /**
   * Kesin taramanın en uzun oyunu. Daha uzun oyunlarda durum sayısı milyonları geçer; onlar benzetimle denenir.
   * Erişilebilirlik için bu yeterli: kısa oyunda gelebilen bir dal uzun oyunda da gelebilir (her yol adımı aynı kurallarla seçilir).
   */
  kesinEnCok?: number;
  /** Kesin taramada bir adımda en çok durum (güvenlik sınırı). */
  durumSiniri?: number;
}

export interface AgacRaporu {
  /** Gerçek sorunlar: CI bunlarla durur. */
  hatalar: string[];
  /** Kusur değil ama bakılmaya değer: nadir dallar, her oyunda tutan dilekler. */
  uyarilar: string[];
  istatistik: {
    sahne: number;
    secenek: number;
    son: number;
    bayrak: number;
    /** Uzunluk başına kesin taramada son adımdaki durum sayısı. */
    durumlar: Record<number, number>;
    /** Benzetimde görülen sahne, son ve seçenek oranı (0–1) ve kaybolan devam oranı. */
    benzetim?: { oyun: number; sahne: number; son: number; secenek: number; devamKaybi: number };
  };
}

interface Cikis {
  no: number;
  ac?: readonly string[];
  kapat?: readonly string[];
  sonraki?: string;
}

/** Sahnenin her seçeneği: kim sahnesinde tek "seçenek" (bayrak açar). */
export function cikislar(s: Sahne): Cikis[] {
  if (s.secim.tur === "kim") return [{ no: 0, ...(s.secim.bayrak ? { ac: s.secim.bayrak } : {}) }];
  return s.secim.secenekler.map((c, no) => ({
    no,
    ...(c.bayrak ? { ac: c.bayrak } : {}),
    ...(c.sil ? { kapat: c.sil } : {}),
    ...(c.sonraki ? { sonraki: c.sonraki } : {}),
  }));
}

/** Sahnenin bir seçeneği devam sahnesine gidiyor mu. */
export function devamiVar(s: Sahne): boolean {
  return s.secim.tur !== "kim" && s.secim.secenekler.some((c) => c.sonraki);
}

/** Bu bayraklarla seçilebilecek sonlar: koşulu tutanlar arasında en yüksek öncelikliler. sonSec ile aynı kural. */
export function seciliSonlar(dizi: Dizi, bayraklar: ReadonlySet<string>): Son[] {
  const uyan = dizi.sonlar.filter((s) => kosulTutar(s.kosul, bayraklar));
  const havuz = uyan.length ? uyan : dizi.sonlar.filter((s) => !s.kosul?.var?.length);
  const puan = (s: Son) => (s.kosul?.var?.length ?? 0) * 2 + (s.kosul?.yok?.length ? 1 : 0);
  const enIyi = Math.max(...havuz.map(puan));
  return havuz.filter((s) => puan(s) === enIyi);
}

/** Kesin tarama ve (istenirse) benzetim. */
export function agacTara(dizi: Dizi, ayar: AgacAyari, kisilik?: Kisilik): AgacRaporu {
  const hatalar: string[] = [];
  const uyarilar: string[] = [];
  const sinir = ayar.durumSiniri ?? 2_000_000;
  const bayrakAdlari = Object.keys(dizi.bayraklar);
  const rapor: AgacRaporu = {
    hatalar,
    uyarilar,
    istatistik: {
      sahne: dizi.sahneler.length,
      secenek: dizi.sahneler.reduce((t, s) => t + cikislar(s).length, 0),
      son: dizi.sonlar.length,
      bayrak: bayrakAdlari.length,
      durumlar: {},
    },
  };
  if (bayrakAdlari.length > 30) {
    hatalar.push(`bayrak sayısı ${bayrakAdlari.length}; tarama en çok 30 bayrakla çalışır`);
    return rapor;
  }
  const bit = new Map(bayrakAdlari.map((b, i) => [b, 1 << i] as const));
  const maske = (liste?: readonly string[]) => (liste ?? []).reduce((m, b) => m | (bit.get(b) ?? 0), 0);
  const kume = (m: number) => new Set(bayrakAdlari.filter((_, i) => m & (1 << i)));

  // Sahneleri sayıya çevir: koşul maskeleri ve çıkışlar.
  const sahneler = dizi.sahneler.map((s, i) => ({
    i,
    s,
    var: maske(s.kosul?.var),
    yok: maske(s.kosul?.yok),
    cikis: cikislar(s).map((c) => ({
      no: c.no,
      sonraki: c.sonraki,
      ac: maske(c.ac),
      kapat: maske(c.kapat),
      hedef: c.sonraki ? dizi.sahneler.findIndex((x) => x.id === c.sonraki) : -1,
    })),
  }));
  type SayiSahne = (typeof sahneler)[number];
  const tutar = (x: SayiSahne, m: number) => (m & x.var) === x.var && (m & x.yok) === 0;
  const bolumde = (b: Bolum) => sahneler.filter((x) => x.s.bolum === b && !x.s.devam);

  const gorulenSahne = new Set<number>();
  const gorulenSecenek = new Set<string>();
  const gorulenSon = new Set<string>();
  const oynananDevam = new Set<number>();
  let isineYarayan = 0;
  let sondaAcik = 0;
  let sondaKapali = 0;
  const hepsi = (1 << bayrakAdlari.length) - 1;

  /** Durum: bayrak maskesi ve bekleyen devam sahnesi (+1; 0 = yok). */
  const kod = (m: number, bekleyen: number) => m * 128 + bekleyen;
  type Katman = Set<number>;

  /** Bir adım: oda.sahneBul ve secimBitti ile aynı kurallar. */
  const adim = (katman: Katman, bolum: Bolum, sonYol: boolean, yer: string): Katman => {
    const yeni: Katman = new Set();
    const aday = bolumde(bolum);
    const etkileyen = aday.reduce((m, x) => m | x.var | x.yok, 0);
    for (const k of katman) {
      const m = Math.floor(k / 128);
      let bekleyen = (k % 128) - 1;
      isineYarayan |= m & etkileyen;
      if (bekleyen >= 0) {
        const devam = sahneler[bekleyen]!;
        if (devam.s.bolum === "yol" && bolum !== "yol") bekleyen = -1;
        else if (devam.s.bolum === bolum) {
          gorulenSahne.add(devam.i);
          oynananDevam.add(devam.i);
          for (const c of devam.cikis) {
            gorulenSecenek.add(`${devam.i}#${c.no}`);
            yeni.add(kod((m & ~c.kapat) | c.ac, c.hedef + 1));
          }
          continue;
        }
      }
      let secilebilir = aday.filter((x) => tutar(x, m));
      if (sonYol) {
        const devamsiz = secilebilir.filter((x) => !devamiVar(x.s));
        if (devamsiz.length) secilebilir = devamsiz;
      }
      if (!secilebilir.length) {
        hatalar.push(`${yer}: seçilebilecek sahne yok (açık bayraklar: ${[...kume(m)].join(", ") || "hiç"})`);
        continue;
      }
      for (const x of secilebilir) {
        gorulenSahne.add(x.i);
        for (const c of x.cikis) {
          gorulenSecenek.add(`${x.i}#${c.no}`);
          const sonra = c.hedef >= 0 ? c.hedef : bekleyen;
          yeni.add(kod((m & ~c.kapat) | c.ac, sonra + 1));
        }
      }
    }
    if (yeni.size > sinir) {
      hatalar.push(`${yer}: durum sayısı ${yeni.size}, tarama sınırı ${sinir} aşıldı`);
      return new Set();
    }
    return yeni;
  };

  /** Oyun sonu: doruktaki seçeneğin devamı varsa bir "bis" sahnesi oynanır, sonra son seçilir. */
  const bitir = (katman: Katman, toplam: number) => {
    const sonda: Katman = new Set();
    for (const k of katman) {
      const bekleyen = (k % 128) - 1;
      if (bekleyen >= 0 && sahneler[bekleyen]!.s.bolum === "doruk") {
        for (const y of adim(new Set([k]), "doruk", false, `${toplam} sahnelik oyunun bis sahnesi`)) sonda.add(y);
      } else sonda.add(k);
    }
    rapor.istatistik.durumlar[toplam] = sonda.size;
    const bakilan = new Set<number>();
    const sonMaskeleri = dizi.sonlar.reduce((t, s) => t | maske(s.kosul?.var) | maske(s.kosul?.yok), 0);
    for (const k of sonda) {
      const m = Math.floor(k / 128);
      if (bakilan.has(m)) continue;
      bakilan.add(m);
      for (const s of seciliSonlar(dizi, kume(m))) gorulenSon.add(s.id);
      sondaAcik |= m;
      sondaKapali |= ~m & hepsi;
      isineYarayan |= m & sonMaskeleri;
    }
  };

  // Açılış bir kez; yol adımları uzunluklar arasında paylaşılır.
  const yollar: Katman[] = [adim(new Set([kod(0, 0)]), "acilis", false, "açılış")];
  const kesinSon = Math.min(ayar.enCok, ayar.kesinEnCok ?? 9);
  for (let toplam = ayar.enAz; toplam <= kesinSon; toplam++) {
    const yolSayisi = toplam - 2;
    while (yollar.length < yolSayisi) yollar.push(adim(yollar[yollar.length - 1]!, "yol", false, `${yollar.length}. yol adımı`));
    const sonYol = adim(yollar[yolSayisi - 1]!, "yol", true, `${toplam} sahnelik oyunun son yol adımı`);
    bitir(adim(sonYol, "doruk", false, `${toplam} sahnelik oyunun doruğu`), toplam);
  }

  for (const x of sahneler) {
    const s = x.s;
    if (!gorulenSahne.has(x.i)) {
      const neden = s.devam ? "ona giden seçenek hiçbir oyunda zamanında gelmiyor" : s.kosul ? `koşulu (${kosulYazi(s)}) bu bölümde hiç tutmuyor` : "bölümünde hiç sıra gelmiyor";
      hatalar.push(`sahne ${s.id} hiçbir oyunda gelemiyor: ${neden}`);
      continue;
    }
    for (const c of x.cikis) {
      if (!gorulenSecenek.has(`${x.i}#${c.no}`)) hatalar.push(`sahne ${s.id} seçenek ${c.no + 1} hiçbir oyunda seçilemiyor`);
      if (c.sonraki && c.hedef < 0) hatalar.push(`sahne ${s.id} seçenek ${c.no + 1}: "${c.sonraki}" diye sahne yok (kırık geçiş)`);
      else if (c.hedef >= 0 && !oynananDevam.has(c.hedef)) hatalar.push(`sahne ${s.id} seçenek ${c.no + 1}: devamı ${c.sonraki} hiçbir oyunda oynanamıyor (kırık geçiş)`);
    }
  }
  for (const son of dizi.sonlar) {
    if (!gorulenSon.has(son.id)) hatalar.push(`son ${son.id} hiçbir oyunda seçilemiyor: koşulu tutmuyor ya da hep daha öncelikli bir son geliyor`);
  }
  bayrakAdlari.forEach((b, i) => {
    if (!(sondaAcik & (1 << i))) hatalar.push(`"${b}" bayrağı hiçbir oyunun sonunda açık değil`);
    else if (!(isineYarayan & (1 << i))) hatalar.push(`"${b}" bayrağı açılıyor ama sonrasında ona bakan hiçbir sahne ya da son gelemiyor (çıkmaz dal)`);
  });
  if (kisilik) {
    for (const t of kisilik.tipler) {
      for (const dilek of t.dilekler) {
        const b = bit.get(dilek.replace(/^!/, "")) ?? 0;
        const tutabilir = dilek.startsWith("!") ? sondaKapali & b : sondaAcik & b;
        const tutmayabilir = dilek.startsWith("!") ? sondaAcik & b : sondaKapali & b;
        if (!tutabilir) hatalar.push(`tip ${t.id}: "${dilek}" dileği hiçbir oyunda tutamıyor`);
        else if (!tutmayabilir) uyarilar.push(`tip ${t.id}: "${dilek}" dileği her oyunda tutuyor`);
      }
    }
  }
  for (let toplam = ayar.enAz; toplam <= ayar.enCok; toplam++) {
    const yer = Array.from({ length: toplam }, (_, no) => no).some((no) => bolumu(no, toplam) === "yol" && no >= Math.floor(toplam / 2));
    if (!yer) hatalar.push(`${toplam} sahnelik oyunda koro sahnesine yer yok`);
  }
  if (ayar.benzetim) benzet(dizi, ayar, rapor);
  return rapor;
}

function kosulYazi(s: Sahne): string {
  return [...(s.kosul?.var ?? []).map((b) => `+${b}`), ...(s.kosul?.yok ?? []).map((b) => `-${b}`)].join(" ");
}

/** Gerçek ağırlıklarla rastgele oyunlar: nadir dallar ve kaybolan devam sahneleri. */
function benzet(dizi: Dizi, ayar: AgacAyari, rapor: AgacRaporu): void {
  const sahneSay = new Map<string, number>();
  const sonSay = new Map<string, number>();
  const secenekSay = new Set<string>();
  let devamIstendi = 0;
  let devamKayboldu = 0;
  let oyun = 0;
  const kok = Rng.tohumdan("agac-benzetim");
  for (let toplam = ayar.enAz; toplam <= ayar.enCok; toplam++) {
    for (let i = 0; i < (ayar.benzetim ?? 0); i++) {
      oyun++;
      const r = kok.catal(`${toplam}/${i}`);
      const bayraklar = new Set<string>();
      const kullanilan = new Set<string>();
      const gecmis: SecimTuru[] = [];
      const resimler: string[] = [];
      let bekleyen: string | undefined;
      let uzunluk = toplam;
      for (let no = 0; no < uzunluk; no++) {
        const bolum = bolumu(no, uzunluk);
        let sahne: Sahne | undefined;
        if (bekleyen) {
          const devam = dizi.sahneler.find((s) => s.id === bekleyen);
          if (!devam || kullanilan.has(devam.id) || (devam.bolum === "yol" && bolum !== "yol")) {
            devamKayboldu++;
            bekleyen = undefined;
          } else if (devam.bolum === bolum) {
            sahne = devam;
            bekleyen = undefined;
          }
        }
        sahne ??= sahneSec(r.catal(`s${no}`), dizi, { bolum, bayraklar, kullanilan, gecmis, resimler, devamsiz: no === uzunluk - 2 });
        kullanilan.add(sahne.id);
        resimler.push(sahne.resim);
        gecmis.push(sahne.secim.tur);
        sahneSay.set(sahne.id, (sahneSay.get(sahne.id) ?? 0) + 1);
        const cs = cikislar(sahne);
        const c = cs[r.tamsayi(cs.length)]!;
        secenekSay.add(`${sahne.id}#${c.no}`);
        bayrakUygula(bayraklar, c.ac, c.kapat);
        if (c.sonraki) {
          if (bekleyen) devamKayboldu++;
          devamIstendi++;
          bekleyen = c.sonraki;
        }
        // Doruktaki seçeneğin devamı: oyun bir sahne uzar (oda ile aynı kural).
        if (no === uzunluk - 1 && uzunluk === toplam && bekleyen && dizi.sahneler.find((s) => s.id === bekleyen)?.bolum === "doruk") uzunluk++;
      }
      if (bekleyen) devamKayboldu++;
      const son = sonSec(r.catal("son"), dizi, bayraklar);
      sonSay.set(son.id, (sonSay.get(son.id) ?? 0) + 1);
    }
  }
  rapor.istatistik.benzetim = {
    oyun,
    sahne: sahneSay.size / dizi.sahneler.length,
    son: sonSay.size / dizi.sonlar.length,
    secenek: secenekSay.size / rapor.istatistik.secenek,
    devamKaybi: devamIstendi ? devamKayboldu / devamIstendi : 0,
  };
  const nadir = oyun / 1000;
  for (const s of dizi.sahneler) {
    const n = sahneSay.get(s.id) ?? 0;
    if (n < nadir) rapor.uyarilar.push(`sahne ${s.id}: ${oyun} oyunda ${n} kez geldi (binde birden az)`);
  }
  for (const s of dizi.sonlar) {
    const n = sonSay.get(s.id) ?? 0;
    if (n < nadir) rapor.uyarilar.push(`son ${s.id}: ${oyun} oyunda ${n} kez geldi (binde birden az)`);
  }
}

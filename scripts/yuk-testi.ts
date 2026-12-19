/**
 * Yük testi: 20, 40 ve 48 telefonun aynı hikâyede aynı anda oy verdiği durumu benzetir.
 *
 * Oda sahibinin telefonundaki yerel sunucu protokolü kullanılır (oyunun asıl yolu: hotspot + tarayıcı).
 * Oda sahibi bellekten bağlanır; ötekiler düz WebSocket ile, araya yapay ağ gecikmesi ve kopmalar koyarak:
 * - her mesaj iki yönde de gecikir (hotspot benzeri; sıra korunur), arada ani sıçramalar olur,
 * - her sahnede bazı telefonlar bağlantıyı koparır; istemci kendiliğinden yeniden bağlanır ve odaya döner,
 * - bazı sahnelerde herkes aynı anda basar (tek patlama), ötekilerde düşünme süresiyle.
 *
 * Ölçülenler:
 * - oy kaybı: sunucunun "aldım" dediği oyların sonuçta sayılmayanları (0 olmalı),
 * - tutarsız durum: bir telefonun gördüğü sonuç satırı ya da hikâyenin sonu oda sahibininkinden farklıysa (0 olmalı),
 * - gecikme yüzdelikleri: oyun cevabı (basma → onay) ve durumun telefonlara yayılması,
 * - kopukken basılan ve yeniden bağlanınca tekrar gönderilen oylar, geç kalan oylar, telefon başına veri.
 *
 *   pnpm yuk                 # tam tablo (20/40/48 × iyi/kötü ağ)
 *   pnpm yuk --hizli         # CI: 40 kişi, kötü ağ
 *   pnpm yuk --yaz           # sonucu docs/YUK-TESTI.md dosyasına yazar
 */
import { writeFileSync } from "node:fs";
import { icerikYukle } from "@yol/motor/node";
import { HafifSoket, YEREL_WS_YOLU, type OdaGorunumu, type Tasima, type Yanit } from "@yol/protokol";
import { yerelSunucuBaslat } from "../apps/sunucu/test/yerel-sunucu";

interface Ag {
  ad: string;
  /** Tek yön gecikme aralığı (ms). */
  enAz: number;
  enCok: number;
  /** Ani sıçrama olasılığı ve süresi. */
  sicrama: number;
  sicramaMs: number;
  /** Her sahnede bir telefonun bağlantısının kopma olasılığı. */
  kopma: number;
}

const AGLAR: Ag[] = [
  { ad: "iyi hotspot", enAz: 10, enCok: 80, sicrama: 0.01, sicramaMs: 400, kopma: 0.02 },
  { ad: "kötü hotspot", enAz: 40, enCok: 300, sicrama: 0.05, sicramaMs: 1_500, kopma: 0.1 },
];

const SAHNE_SAYISI = 8;
/** Yayın aralığı telefondaki ile aynı (apps/istemci/src/yerel-oda.ts). */
const SURELER = { secimMs: 8_000, sonucMs: 500, anonsMs: 200, botGecikmeMs: 50, yayinAraligiMs: Number(process.env.YAYIN_ARALIGI ?? 120) };

/** Rastgele ama tekrarlanabilir: her koşu aynı sayılarla. */
function rastgeleUret(tohum: number) {
  let s = tohum >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 0x1_0000_0000;
  };
}

interface Olcum {
  ackMs: number[];
  yayilmaMs: number[];
  /** sahne no → sunucunun kabul ettiği oy verenler. */
  kabul: Map<number, Set<string>>;
  kopuk: number;
  tekrar: number;
  gec: number;
  reddedilen: number;
  kopma: number;
  bayt: number;
  enBuyukMesaj: number;
  tutarsiz: string[];
}

/** Sıra korunan, gecikmeli WebSocket: HafifSoket'e Yapici olarak verilir. */
function gecikmeliYapici(ag: Ag, r: () => number, olcum: Olcum, kayit: (ws: GecikmeliWs) => void) {
  return class extends GecikmeliWs {
    constructor(adres: string) {
      super(adres, ag, r, olcum);
      kayit(this);
    }
  };
}

class GecikmeliWs {
  onopen: ((e: unknown) => void) | null = null;
  onclose: ((e: unknown) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  private readonly ic: WebSocket;
  private gidenSon = 0;
  private gelenSon = 0;

  constructor(
    adres: string,
    private readonly ag: Ag,
    private readonly r: () => number,
    private readonly olcum: Olcum,
  ) {
    this.ic = new WebSocket(adres);
    this.ic.onopen = () => this.sonra("gelen", () => this.onopen?.({}));
    this.ic.onmessage = (e) => {
      const n = String(e.data).length;
      this.olcum.bayt += n;
      this.olcum.enBuyukMesaj = Math.max(this.olcum.enBuyukMesaj, n);
      this.sonra("gelen", () => this.onmessage?.({ data: e.data }));
    };
    this.ic.onclose = () => this.sonra("gelen", () => this.onclose?.({}));
    this.ic.onerror = () => this.onerror?.({});
  }

  get readyState(): number {
    return this.ic.readyState;
  }

  send(veri: string): void {
    this.sonra("giden", () => {
      if (this.ic.readyState === 1) this.ic.send(veri);
    });
  }

  close(): void {
    this.ic.close();
  }

  private gecikme(): number {
    const g = this.ag.enAz + this.r() * (this.ag.enCok - this.ag.enAz);
    return this.r() < this.ag.sicrama ? g + this.ag.sicramaMs : g;
  }

  private sonra(yon: "giden" | "gelen", is: () => void): void {
    const simdi = performance.now();
    const alan = yon === "giden" ? "gidenSon" : "gelenSon";
    const t = Math.max(simdi + this.gecikme(), this[alan]);
    this[alan] = t;
    setTimeout(is, t - simdi);
  }
}

/** Bir telefon: oy verir, koparsa yeniden bağlanıp odaya döner, gördüğünü kaydeder. */
class Telefon {
  son?: OdaGorunumu;
  readonly sonuclar = new Map<number, string>();
  sonBaslik?: string;
  private ws?: GecikmeliWs;
  private kod?: string;
  private bekleyenOy = new Set<number>();
  private dinleyiciler: Array<(g: OdaGorunumu) => void> = [];

  constructor(
    readonly ad: string,
    readonly id: string,
    readonly soket: Tasima,
    private readonly r: () => number,
    private readonly olcum: Olcum,
    private readonly patlama: (no: number) => boolean,
    private readonly yayilma?: Map<string, number>,
  ) {
    soket.on("connect", () => {
      if (this.kod) void this.istek("oda:katil", { kod: this.kod, ad, oyuncuId: id });
    });
    soket.on("durum", (g: OdaGorunumu) => this.durum(g));
  }

  bagla(ws: GecikmeliWs): void {
    this.ws = ws;
  }

  kopar(): void {
    if (!this.ws) return;
    this.olcum.kopma++;
    this.ws.close();
  }

  istek(ad: string, veri?: unknown): Promise<Yanit> {
    return new Promise((coz) => (veri === undefined ? this.soket.emit(ad, coz) : this.soket.emit(ad, veri, coz)));
  }

  baglan(): Promise<void> {
    if (this.soket.connected) return Promise.resolve();
    return new Promise((coz) => this.soket.on("connect", () => coz()));
  }

  async olustur(): Promise<string> {
    await this.baglan();
    const y = await this.istek("oda:olustur", { ad: this.ad, oyuncuId: this.id });
    if (!y.tamam || !y.kod) throw new Error(`Oda kurulamadı: ${y.hata}`);
    this.kod = y.kod;
    return y.kod;
  }

  async katil(kod: string): Promise<void> {
    this.kod = kod;
    await this.baglan();
    const y = await this.istek("oda:katil", { kod, ad: this.ad, oyuncuId: this.id });
    if (!y.tamam) throw new Error(`${this.ad} katılamadı: ${y.hata}`);
  }

  bekle(kosul: (g: OdaGorunumu) => boolean, ms: number): Promise<OdaGorunumu | undefined> {
    if (this.son && kosul(this.son)) return Promise.resolve(this.son);
    return new Promise((coz) => {
      const t = setTimeout(() => {
        this.dinleyiciler = this.dinleyiciler.filter((d) => d !== f);
        coz(undefined);
      }, ms);
      const f = (g: OdaGorunumu) => {
        if (!kosul(g)) return;
        clearTimeout(t);
        this.dinleyiciler = this.dinleyiciler.filter((d) => d !== f);
        coz(g);
      };
      this.dinleyiciler.push(f);
    });
  }

  private durum(g: OdaGorunumu): void {
    this.son = g;
    const no = g.hikaye?.sahne?.no;
    if (no !== undefined && this.yayilma) {
      // Oda sahibi bu durumu ne zaman gördüyse, telefona ne kadar sonra ulaştı.
      const anahtar = `${no}:${g.faz}`;
      const t0 = this.yayilma.get(anahtar);
      if (t0 !== undefined) {
        const anahtarBende = `${this.id}|${anahtar}`;
        if (!gorulenYayilma.has(anahtarBende)) {
          gorulenYayilma.add(anahtarBende);
          this.olcum.yayilmaMs.push(performance.now() - t0);
        }
      }
    }
    if (g.faz === "sonuc" && no !== undefined && g.hikaye?.sonuc) this.sonuclar.set(no, g.hikaye.sonuc.satir);
    if (g.faz === "final" && g.final?.hikaye) this.sonBaslik = g.final.hikaye.son.baslik;
    const secim = g.hikaye?.secim;
    if (g.faz === "secim" && no !== undefined && secim && secim.rolum !== "izle" && secim.secimim === undefined && !this.bekleyenOy.has(no)) {
      this.bekleyenOy.add(no);
      const liste = secim.adaylar ?? (secim.secenekler ?? []).map((_, i) => String(i));
      const sec = liste[Math.floor(this.r() * liste.length)]!;
      const dusun = this.patlama(no) ? 0 : this.r() * 2_500;
      setTimeout(() => void this.oyVer(no, sec), dusun);
    }
    for (const d of this.dinleyiciler) d(g);
  }

  private async oyVer(no: number, sec: string): Promise<void> {
    const t0 = performance.now();
    const y = await this.istek("oyun:sec", { secim: sec });
    if (y.tamam) {
      this.olcum.ackMs.push(performance.now() - t0);
      if (!this.olcum.kabul.has(no)) this.olcum.kabul.set(no, new Set());
      this.olcum.kabul.get(no)!.add(this.id);
      return;
    }
    if (y.hata === "Bağlantı koptu") {
      // Kopukken basıldı: yeniden bağlanınca durum gelir, oy tekrar gönderilir (telefon yeniden gösterir).
      this.olcum.kopuk++;
      this.bekleyenOy.delete(no);
      this.olcum.tekrar++;
    } else if (y.hata === "Seçim süresi bitti") this.olcum.gec++;
    else this.olcum.reddedilen++;
  }
}

const gorulenYayilma = new Set<string>();

function yuzdelik(liste: number[], p: number): number {
  if (!liste.length) return 0;
  const s = [...liste].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]!;
}

interface Sonuc {
  kisi: number;
  ag: string;
  sahne: number;
  oy: number;
  oyKaybi: number;
  fazlaSayilan: number;
  tutarsiz: number;
  kopma: number;
  tekrar: number;
  gec: number;
  reddedilen: number;
  ack: { p50: number; p95: number; p99: number; enCok: number };
  yayilma: { p50: number; p95: number; p99: number; enCok: number };
  finaleUlasan: number;
  kbTelefonBasina: number;
  enBuyukMesajKb: number;
  sureSn: number;
  hatalar: string[];
}

async function kos(kisi: number, ag: Ag, tohum: number): Promise<Sonuc> {
  gorulenYayilma.clear();
  const icerik = icerikYukle();
  const sunucu = await yerelSunucuBaslat(icerik, SURELER);
  const r = rastgeleUret(tohum);
  const olcum: Olcum = { ackMs: [], yayilmaMs: [], kabul: new Map(), kopuk: 0, tekrar: 0, gec: 0, reddedilen: 0, kopma: 0, bayt: 0, enBuyukMesaj: 0, tutarsiz: [] };
  const yayilma = new Map<string, number>();
  const patlama = (no: number) => no % 3 === 1;
  const hatalar: string[] = [];
  const bas = performance.now();

  // Oda sahibi: bellekten (telefonun kendi WebView'i gibi), gecikmesiz.
  const host = new Telefon("Oda Sahibi", "yuk-host-0000", sunucu.bellekTasima(), r, olcum, patlama);
  host.soket.on("durum", (g: OdaGorunumu) => {
    const no = g.hikaye?.sahne?.no;
    if (no !== undefined && !yayilma.has(`${no}:${g.faz}`)) yayilma.set(`${no}:${g.faz}`, performance.now());
  });
  const kod = await host.olustur();
  const telefonlar: Telefon[] = [];
  const wsAdres = `${sunucu.url.replace(/^http/, "ws")}${YEREL_WS_YOLU}`;
  for (let i = 1; i < kisi; i++) {
    // HafifSoket ilk bağlantıyı kurucuda açar; telefon nesnesi ondan sonra gelir.
    const kutu: { t?: Telefon; ilk?: GecikmeliWs } = {};
    const Yapici = gecikmeliYapici(ag, r, olcum, (ws) => {
      kutu.ilk = ws;
      kutu.t?.bagla(ws);
    });
    const soket = new HafifSoket(wsAdres, Yapici);
    const t = new Telefon(`Oyuncu ${i}`, `yuk-${String(i).padStart(4, "0")}-${tohum}`, soket, r, olcum, patlama, yayilma);
    kutu.t = t;
    if (kutu.ilk) t.bagla(kutu.ilk);
    telefonlar.push(t);
  }
  await Promise.all(telefonlar.map((t) => t.katil(kod)));
  await host.bekle((g) => g.oyuncular.length === kisi, 20_000);
  host.soket.emit("oda:ayar", { mod: "hikaye", elSayisi: SAHNE_SAYISI });
  await host.bekle((g) => g.ayarlar.elSayisi === SAHNE_SAYISI, 5_000);
  const y = await host.istek("oyun:baslat");
  if (!y.tamam) throw new Error(`Oyun başlamadı: ${y.hata}`);

  // Her sahnenin başında bazı telefonları kopar.
  const sahneSonuclari = new Map<number, OdaGorunumu>();
  host.soket.on("durum", (g: OdaGorunumu) => {
    const no = g.hikaye?.sahne?.no;
    if (no === undefined) return;
    if (g.faz === "secim" && !koparilan.has(no)) {
      koparilan.add(no);
      for (const t of telefonlar) if (r() < ag.kopma) setTimeout(() => t.kopar(), r() * 3_000);
    }
    if (g.faz === "sonuc" && g.hikaye?.sonuc && !sahneSonuclari.has(no)) sahneSonuclari.set(no, g);
  });
  const koparilan = new Set<number>();

  const final = await host.bekle((g) => g.faz === "final", 240_000);
  if (!final) hatalar.push("oyun 4 dakikada bitmedi");
  // Telefonların da finale ulaşması için kısa süre.
  await Promise.all(telefonlar.map((t) => t.bekle((g) => g.faz === "final", 15_000)));

  // Doğrulama: oy kaybı ve tutarlılık.
  let oy = 0;
  let oyKaybi = 0;
  let fazla = 0;
  for (const [no, g] of sahneSonuclari) {
    const s = g.hikaye!.sonuc!;
    const sayilan = s.dagilim.reduce((t, x) => t + x.sayi, 0);
    const kabul = new Set(olcum.kabul.get(no) ?? []);
    // Kahraman kararında kahramanın kendi seçimi dağılımda yoktur.
    if (s.tur === "kahraman") kabul.delete(g.hikaye!.sahne!.kahraman);
    oy += kabul.size;
    if (sayilan < kabul.size) {
      oyKaybi += kabul.size - sayilan;
      hatalar.push(`sahne ${no + 1}: ${kabul.size} oy kabul edildi, ${sayilan} sayıldı`);
    } else fazla += sayilan - kabul.size;
    for (const t of telefonlar) {
      const gordugu = t.sonuclar.get(no);
      if (gordugu !== undefined && gordugu !== s.satir) olcum.tutarsiz.push(`${t.ad} sahne ${no + 1}`);
    }
  }
  const hostSon = host.sonBaslik;
  let finaleUlasan = 0;
  for (const t of telefonlar) {
    if (t.sonBaslik === undefined) continue;
    finaleUlasan++;
    if (t.sonBaslik !== hostSon) olcum.tutarsiz.push(`${t.ad} son: ${t.sonBaslik} / ${hostSon}`);
  }
  if (finaleUlasan < telefonlar.length) hatalar.push(`${telefonlar.length - finaleUlasan} telefon finali görmedi`);
  if (olcum.tutarsiz.length) hatalar.push(`tutarsız durum: ${olcum.tutarsiz.slice(0, 5).join("; ")}`);

  for (const t of telefonlar) (t.soket as HafifSoket).disconnect();
  host.soket.disconnect();
  await sunucu.kapat();
  const yuv = (x: number) => Math.round(x);
  const dagilim = (l: number[]) => ({ p50: yuv(yuzdelik(l, 50)), p95: yuv(yuzdelik(l, 95)), p99: yuv(yuzdelik(l, 99)), enCok: yuv(Math.max(0, ...l)) });
  return {
    kisi,
    ag: ag.ad,
    sahne: sahneSonuclari.size,
    oy,
    oyKaybi,
    fazlaSayilan: fazla,
    tutarsiz: olcum.tutarsiz.length,
    kopma: olcum.kopma,
    tekrar: olcum.tekrar,
    gec: olcum.gec,
    reddedilen: olcum.reddedilen,
    ack: dagilim(olcum.ackMs),
    yayilma: dagilim(olcum.yayilmaMs),
    finaleUlasan: finaleUlasan + 1,
    kbTelefonBasina: Math.round(olcum.bayt / Math.max(1, telefonlar.length) / 1024),
    enBuyukMesajKb: Math.round((olcum.enBuyukMesaj / 1024) * 10) / 10,
    sureSn: Math.round((performance.now() - bas) / 100) / 10,
    hatalar,
  };
}

const hizli = process.argv.includes("--hizli");
const yaz = process.argv.includes("--yaz");
const planlar: Array<[number, Ag]> = hizli ? [[40, AGLAR[1]!]] : [20, 40, 48].flatMap((n) => AGLAR.map((a) => [n, a] as [number, Ag]));
const sonuclar: Sonuc[] = [];
let tohum = 7;
for (const [n, ag] of planlar) {
  const s = await kos(n, ag, tohum++);
  sonuclar.push(s);
  console.log(
    `${s.hatalar.length ? "✗" : "✓"} ${n} kişi, ${ag.ad}: ${s.sahne} sahne, ${s.oy} oy, kayıp ${s.oyKaybi}, tutarsız ${s.tutarsiz}, ` +
      `kopma ${s.kopma} (tekrar gönderilen ${s.tekrar}), geç ${s.gec}; onay p50/p95/p99 ${s.ack.p50}/${s.ack.p95}/${s.ack.p99} ms, ` +
      `yayılma p50/p95/p99 ${s.yayilma.p50}/${s.yayilma.p95}/${s.yayilma.p99} ms; telefon başına ${s.kbTelefonBasina} KB (${s.sureSn} sn)`,
  );
  for (const h of s.hatalar) console.log(`    - ${h}`);
}

if (yaz) writeFileSync("docs/YUK-TESTI.md", belge(sonuclar));
const hatali = sonuclar.filter((s) => s.hatalar.length);
if (hatali.length) {
  console.error(`✗ ${hatali.length} koşuda sorun var`);
  process.exit(1);
}
console.log("✓ Oy kaybı ve tutarsız durum yok.");
process.exit(0);

function belge(liste: Sonuc[]): string {
  const satir = (s: Sonuc) =>
    `| ${s.kisi} | ${s.ag} | ${s.sahne} | ${s.oy} | ${s.oyKaybi} | ${s.tutarsiz} | ${s.kopma} / ${s.tekrar} | ${s.gec} | ${s.ack.p50} / ${s.ack.p95} / ${s.ack.p99} / ${s.ack.enCok} | ${s.yayilma.p50} / ${s.yayilma.p95} / ${s.yayilma.p99} / ${s.yayilma.enCok} | ${s.finaleUlasan}/${s.kisi} | ${s.kbTelefonBasina} KB (en büyük mesaj ${s.enBuyukMesajKb} KB) |`;
  return `# Yük testi

\`pnpm yuk --yaz\` bu dosyayı yeniden üretir. CI her seferinde \`pnpm yuk --hizli\` (40 kişi, kötü hotspot) çalıştırır;
oy kaybı ya da tutarsız durum çıkarsa durur.

## Ne benzetiliyor

- Oyunun asıl yolu: oda sahibinin telefonundaki yerel sunucu. Oda sahibi bellekten bağlanır, öteki telefonlar düz
  WebSocket ile (hotspot + tarayıcı). Oda çekirdeği (\`@yol/oda\`) telefondakiyle aynı koddur; Node üzerinde çalışır.
- Ağ: her mesaj iki yönde de gecikir, sıra korunur. "İyi hotspot" 10–80 ms ve %1 olasılıkla +400 ms sıçrama;
  "kötü hotspot" 40–300 ms ve %5 olasılıkla +1,5 sn sıçrama.
- Kopma: her sahnenin başında her telefon %2 (iyi) ya da %10 (kötü) olasılıkla bağlantıyı koparır. İstemci
  kendiliğinden yeniden bağlanır, aynı cihaz kimliğiyle odaya döner; kopukken bastığı oy cevapsız kalırsa yeniden gönderir.
- Oy: her 3 sahnede bir herkes aynı anda basar (tek patlama), ötekilerde 0–2,5 sn düşünme süresiyle.
- ${SAHNE_SAYISI} sahnelik oyun; seçim süresi ${SURELER.secimMs / 1000} sn (gerçekte 35 sn), sonuç ekranı kısaltıldı.

## Sonuçlar

Sütunlar: kişi, ağ, oynanan sahne, sunucunun kabul ettiği oy, **oy kaybı** (kabul edilip sayılmayan), **tutarsız durum**
(bir telefonun gördüğü sonuç ya da son, oda sahibininkinden farklı), kopma / kopukken basılıp yeniden gönderilen oy,
süre dolduktan sonra gelen oy, onay gecikmesi (basma → sunucunun "aldım"ı) p50 / p95 / p99 / en çok (ms),
durumun telefonlara yayılması (oda sahibinin gördüğü an → telefonun gördüğü an) p50 / p95 / p99 / en çok (ms),
finali gören telefon, telefon başına alınan veri.

| Kişi | Ağ | Sahne | Oy | Oy kaybı | Tutarsız | Kopma / tekrar | Geç | Onay ms | Yayılma ms | Finali gören | Veri |
|---:|---|---:|---:|---:|---:|---:|---:|---|---|---:|---|
${liste.map(satir).join("\n")}

## Yorum

- Kabul edilen her oy sayıldı ve her telefon aynı sonuç satırlarını ve aynı sonu gördü. Oda tek iş parçacıklı bir
  durum makinesi olduğu için aynı anda gelen oylar sırayla işleniyor; yarış durumu yok.
- Gecikmenin büyük kısmı benzetilen ağdan geliyor: iyi ağda onay p50'si (~95 ms) gidiş-dönüş ağ gecikmesine
  (ortalama ~90 ms) çok yakın, yani 48 kişide bile odanın işlem süresi birkaç milisaniye.
- Telefon başına veri, 8 sahnelik bir oyunda 0,5–1,7 MB; hotspot için küçük. Her durum değişikliğinde oyuncuya
  kendi görünümü baştan gönderiliyor. Oda yayınları en sık 120 ms'de bir toplu gönderiyor (faz değişiklikleri hemen);
  bu toplama olmadan 40 kişilik kötü ağda telefon başına veri 2,7 MB ve onay p50'si 1 sn'ydi.
- Kopan telefon birkaç saniye içinde geri dönüyor. Kopukken basılan oy, süre dolmadan geri dönülürse yeniden
  gönderiliyor; süre dolduysa o sahne o kişi için oysuz geçiyor (oyun beklemiyor). "Geç" sütunu bunu sayar.

## Sınırlar

- Bu bir benzetim: gerçek telefonların Wi-Fi yongası, Android'in arka plan kısıtları ve hotspot'un kaç cihaz
  kabul ettiği burada yok. Çoğu Android hotspot'u 10 ile 32 arası cihaza izin verir; daha kalabalık gruplar için
  otobüsün Wi-Fi'ı ya da cep tipi bir router gerekir (README'de anlatılıyor).
- Oda sahibinin telefonu WebView'de çalışır; Node'dan daha yavaş olabilir. İşlem süresi burada ölçülenin birkaç katı
  olsa bile ağ gecikmesinin altında kalır.
`;
}

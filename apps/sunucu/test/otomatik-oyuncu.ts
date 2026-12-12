/**
 * Testlerde ve bot betiğinde kullanılan, gerçek bir telefon gibi davranan istemci.
 * İki taşımayla çalışır: Socket.IO (internet sunucusu) ve düz WebSocket (telefondaki yerel sunucu).
 */
import { randomUUID } from "node:crypto";
import { HafifSoket, YEREL_WS_YOLU, type OdaGorunumu, type Tasima, type Yanit } from "@yol/protokol";
import { io } from "socket.io-client";

export interface OtomatikSecenekler {
  /** true ise hiçbir şeye basmaz: süre dolunca oyun onsuz devam eder. */
  pasif?: boolean;
  /** Seçimleri belirlemek için 0–1 arası sayı veren fonksiyon. */
  rastgele?: () => number;
  /** Cevap yazmadan önce beklenecek süre. */
  gecikmeMs?: number;
  /** Var olan bir oyuncunun kimliğiyle geri dönmek için. */
  oyuncuId?: string;
  /** "yerel": telefondaki sunucunun düz WebSocket protokolü. */
  tasima?: "socketio" | "yerel";
  /** Hazır bir taşıma (ör. oda sahibinin telefonundaki bellek bağlantısı). */
  ozelTasima?: Tasima;
}

export class OtomatikOyuncu {
  readonly oyuncuId: string;
  readonly soket: Tasima;
  son?: OdaGorunumu;
  /** Görülen tur sonuçları (tur numarasına göre). */
  readonly sonuclar = new Map<number, NonNullable<OdaGorunumu["tur"]>>();
  readonly bildirimler: string[] = [];
  private readonly yapilanlar = new Set<string>();
  private dinleyiciler: Array<(g: OdaGorunumu) => void> = [];

  constructor(
    url: string,
    readonly ad: string,
    private readonly secenekler: OtomatikSecenekler = {},
  ) {
    this.oyuncuId = secenekler.oyuncuId ?? `test-${randomUUID()}`;
    this.soket = secenekler.ozelTasima ??
      (secenekler.tasima === "yerel"
        ? new HafifSoket(`${url.replace(/^http/, "ws")}${YEREL_WS_YOLU}`)
        : (io(url, { transports: ["websocket"], forceNew: true, reconnection: false }) as unknown as Tasima));
    this.soket.on("durum", (g: OdaGorunumu) => {
      this.son = g;
      if (g.faz === "sonuc" && g.tur?.sonuc) this.sonuclar.set(g.tur.no, g.tur);
      this.tepkiVer(g);
      for (const d of this.dinleyiciler) d(g);
    });
    this.soket.on("bildirim", (b: { metin: string }) => this.bildirimler.push(b.metin));
  }

  baglan(): Promise<void> {
    if (this.soket.connected) return Promise.resolve();
    return new Promise((coz) => {
      const f = () => {
        this.soket.off("connect", f);
        coz();
      };
      this.soket.on("connect", f);
    });
  }

  /** Yanıt bekleyen bir istek gönderir. */
  istek(ad: string, veri?: unknown): Promise<Yanit> {
    return new Promise((coz) => {
      if (veri === undefined) this.soket.emit(ad, coz);
      else this.soket.emit(ad, veri, coz);
    });
  }

  gonder(ad: string, veri?: unknown): void {
    if (veri === undefined) this.soket.emit(ad);
    else this.soket.emit(ad, veri);
  }

  async olustur(): Promise<string> {
    await this.baglan();
    const y = await this.istek("oda:olustur", { ad: this.ad, oyuncuId: this.oyuncuId });
    if (!y.tamam || !y.kod) throw new Error(`Oda kurulamadı: ${y.hata}`);
    return y.kod;
  }

  async katil(kod: string): Promise<Yanit> {
    await this.baglan();
    return this.istek("oda:katil", { kod, ad: this.ad, oyuncuId: this.oyuncuId });
  }

  /** Verilen koşul sağlanana kadar bekler. */
  bekle(kosul: (g: OdaGorunumu) => boolean, zamanAsimiMs = 30_000): Promise<OdaGorunumu> {
    if (this.son && kosul(this.son)) return Promise.resolve(this.son);
    return new Promise((coz, reddet) => {
      const zaman = setTimeout(() => {
        this.dinleyiciler = this.dinleyiciler.filter((d) => d !== dinle);
        reddet(new Error(`${this.ad}: beklenen durum gelmedi (son faz: ${this.son?.faz ?? "yok"})`));
      }, zamanAsimiMs);
      const dinle = (g: OdaGorunumu) => {
        if (!kosul(g)) return;
        clearTimeout(zaman);
        this.dinleyiciler = this.dinleyiciler.filter((d) => d !== dinle);
        coz(g);
      };
      this.dinleyiciler.push(dinle);
    });
  }

  kapat(): void {
    this.soket.disconnect();
  }

  private birKez(anahtar: string, is: () => void): void {
    if (this.yapilanlar.has(anahtar)) return;
    this.yapilanlar.add(anahtar);
    is();
  }

  private tepkiVer(g: OdaGorunumu): void {
    if (this.secenekler.pasif || !g.tur) return;
    const rastgele = this.secenekler.rastgele ?? Math.random;
    const tur = g.tur;
    const gecikme = this.secenekler.gecikmeMs ?? 10;
    if (g.faz === "yaz" && !tur.benimCevabim) {
      this.birKez(`yaz:${g.kod}:${tur.no}`, () => {
        setTimeout(() => {
          const metin = `${this.ad} der ki ${Math.floor(rastgele() * 1000)}`;
          void this.istek("oyun:cevap", { metin }).then((y) => {
            if (!y.tamam) this.bildirimler.push(`cevap reddedildi: ${y.hata}`);
          });
        }, gecikme);
      });
    } else if (g.faz === "oyla" && !tur.benimOyum && tur.secenekler?.length) {
      this.birKez(`oy:${g.kod}:${tur.no}`, () => {
        const s = tur.secenekler!;
        const secim = s[Math.floor(rastgele() * s.length)]!;
        setTimeout(() => {
          void this.istek("oyun:oy", { secim: secim.id }).then((y) => {
            if (!y.tamam) this.bildirimler.push(`oy reddedildi: ${y.hata}`);
          });
        }, gecikme);
      });
    }
  }
}

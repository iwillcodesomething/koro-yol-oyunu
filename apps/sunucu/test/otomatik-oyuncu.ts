/**
 * Testlerde ve bot betiğinde kullanılan, gerçek bir telefon gibi davranan Socket.IO istemcisi.
 * Sunucuya dışarıdan bağlanır; sunucunun kendi botlarından farklıdır.
 */
import { randomUUID } from "node:crypto";
import type { IstemciOlaylari, OdaGorunumu, SunucuOlaylari, Yanit } from "@yol/protokol";
import { io, type Socket } from "socket.io-client";

export interface OtomatikSecenekler {
  /** true ise hiçbir şeye basmaz: süre dolunca sunucu onun yerine seçer. */
  pasif?: boolean;
  /** Seçimleri belirlemek için 0–1 arası sayı veren fonksiyon. */
  rastgele?: () => number;
  /** Host olarak "Devam" demeden önce beklenecek süre. */
  devamGecikmeMs?: number;
}

export class OtomatikOyuncu {
  readonly oyuncuId = `test-${randomUUID()}`;
  readonly soket: Socket<SunucuOlaylari, IstemciOlaylari>;
  son?: OdaGorunumu;
  readonly bolumler = new Map<number, string>();
  readonly bildirimler: string[] = [];
  private readonly yapilanlar = new Set<string>();
  private dinleyiciler: Array<(g: OdaGorunumu) => void> = [];

  constructor(
    url: string,
    readonly ad: string,
    private readonly secenekler: OtomatikSecenekler = {},
  ) {
    this.soket = io(url, { transports: ["websocket"], forceNew: true, reconnection: false });
    this.soket.on("durum", (g) => {
      this.son = g;
      if (g.sonBolum) this.bolumler.set(g.sonBolum.tur, g.sonBolum.metin);
      this.tepkiVer(g);
      for (const d of this.dinleyiciler) d(g);
    });
    this.soket.on("bildirim", (b) => this.bildirimler.push(b.metin));
  }

  baglan(): Promise<void> {
    if (this.soket.connected) return Promise.resolve();
    return new Promise((coz, reddet) => {
      this.soket.once("connect", () => coz());
      this.soket.once("connect_error", reddet);
    });
  }

  async olustur(): Promise<string> {
    await this.baglan();
    const y = await this.soket.emitWithAck("oda:olustur", { ad: this.ad, oyuncuId: this.oyuncuId });
    if (!y.tamam || !y.kod) throw new Error(`Oda kurulamadı: ${y.hata}`);
    return y.kod;
  }

  async katil(kod: string): Promise<Yanit> {
    await this.baglan();
    return this.soket.emitWithAck("oda:katil", { kod, ad: this.ad, oyuncuId: this.oyuncuId });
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
    if (this.secenekler.pasif) return;
    const rastgele = this.secenekler.rastgele ?? Math.random;
    const tur = g.sahne?.tur ?? 0;
    if (g.faz === "tanisma") {
      this.birKez(`hazir:${g.kod}`, () => this.soket.emit("oyun:hazir"));
    } else if (g.faz === "secim" && g.ben.el && !g.ben.secim) {
      this.birKez(`hamle:${tur}`, () => {
        const el = g.ben.el!;
        const kart = el[Math.floor(rastgele() * el.length)]!;
        const adaylar = g.oyuncular.filter((o) => o.id !== g.ben.id);
        const hedef = adaylar[Math.floor(rastgele() * adaylar.length)]!;
        this.soket.emit("oyun:hamle", { kartId: kart.id, hedefId: hedef.id }, (y) => {
          if (!y.tamam) this.bildirimler.push(`hamle reddedildi: ${y.hata}`);
        });
      });
    } else if (g.faz === "hikaye" && g.ben.host) {
      this.birKez(`devam:${tur}`, () => {
        setTimeout(() => this.soket.emit("oyun:devam"), this.secenekler.devamGecikmeMs ?? 20);
      });
    }
  }
}

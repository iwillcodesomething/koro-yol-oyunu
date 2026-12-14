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
  /** Görülen el açılışları (el numarasına göre). */
  readonly acilislar = new Map<number, OdaGorunumu>();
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
      if (g.faz === "acilis" && g.el && (!g.hikaye || g.hikaye.acilis?.hamle)) this.acilislar.set(g.el.no, g);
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

  private sonra(is: () => void): void {
    setTimeout(is, this.secenekler.gecikmeMs ?? 10);
  }

  private istekVeKaydet(ad: string, veri: unknown): void {
    void this.istek(ad, veri).then((y) => {
      if (!y.tamam) this.bildirimler.push(`${ad} reddedildi: ${y.hata}`);
    });
  }

  /** Gerçek bir oyuncu gibi her faza tepki verir. */
  private tepkiVer(g: OdaGorunumu): void {
    if (this.secenekler.pasif) return;
    const rastgele = this.secenekler.rastgele ?? Math.random;
    const ben = g.ben.id;
    const hikaye = g.hikaye;
    if (g.faz === "tanisma" && hikaye?.tanisma && hikaye.tanisma.cevabim === undefined) {
      this.birKez(`tanisma:${g.kod}:${hikaye.tanisma.soru}`, () =>
        this.sonra(() => this.istekVeKaydet("oyun:cevap", { metin: rastgele() < 0.5 ? "" : "kırmızı termos" })),
      );
      return;
    }
    if (!g.el) return;
    const el = `${g.kod}:${g.el.no}`;
    const sarki = g.sarki;
    const soru = hikaye?.soru;
    const acilis = hikaye?.acilis;
    if (g.faz === "soru" && soru && soru.rolum !== "izle" && !soru.secimim) {
      this.birKez(`soru:${el}`, () => {
        const n = soru.rolum === "kaptan" && soru.tur === "sirala" ? Math.min(3, soru.adaylar.length) : 1;
        const kisiler = [...soru.adaylar].sort(() => rastgele() - 0.5).slice(0, n);
        this.sonra(() => this.istekVeKaydet("oyun:sec", { kisiler }));
      });
    } else if (g.faz === "acilis" && acilis?.secenekler && !acilis.hamle) {
      this.birKez(`hamle:${el}`, () => {
        const s = acilis.secenekler![Math.floor(rastgele() * acilis.secenekler!.length)]!;
        const digerleri = g.oyuncular.filter((o) => o.id !== ben && o.grup === g.ben.grup).map((o) => o.id);
        const kisi = s.kisi ? digerleri[Math.floor(rastgele() * digerleri.length)] : undefined;
        this.sonra(() => this.istekVeKaydet("oyun:hamle", { no: s.no, ...(kisi ? { kisi } : {}) }));
      });
    } else if (g.faz === "sira" && sarki && sarki.sira === g.ben.grup) {
      // Takım sırası bende: söyledik der (bazen yanar).
      this.birKez(`sira:${el}:${sarki.sonOlay?.anahtar ?? 0}`, () => {
        if (rastgele() < 0.9) this.sonra(() => this.gonder("oyun:soyledik"));
      });
    } else if (g.faz === "hakem" && sarki?.hakemim && !sarki.hakemOyum) {
      this.birKez(`hakem:${el}:${sarki.sonOlay?.anahtar ?? 0}:${sarki.sira}`, () =>
        this.sonra(() => this.gonder("oyun:hakem", { oy: rastgele() < 0.85 ? "evet" : "hayir" })),
      );
    } else if (g.faz === "mirildan" && sarki?.mirildanan === ben && sarki.sarki) {
      this.birKez(`mirildan:${el}:${sarki.sarki.ad}`, () => this.sonra(() => this.gonder("oyun:bildi", { bildi: rastgele() < 0.6 })));
    }
  }
}

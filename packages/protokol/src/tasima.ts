/**
 * İstemci taşıma katmanı. Socket.IO soketinin oyunda kullanılan küçük bir alt kümesi;
 * böylece aynı arayüz üç yolla çalışır:
 *  - Socket.IO (internet sunucusu),
 *  - HafifSoket: düz WebSocket + JSON (oda sahibinin telefonundaki yerel sunucu),
 *  - bellek: oda sahibinin kendi ekranı, aynı uygulamadaki sunucuya doğrudan bağlanır.
 */
import type { Yanit } from "./index";

/** Yerel sunucuya giden mesaj. `ack` varsa sunucu aynı numarayla yanıt döner. */
export interface IstemciMesaji {
  ad: string;
  veri?: unknown;
  ack?: number;
}

/** Yerel sunucudan gelen mesaj: ya bir olay ya da bir yanıt. */
export type SunucuMesaji = { ad: string; veri: unknown } | { ack: number; veri: Yanit };

/** Yerel sunucunun WebSocket yolu. */
export const YEREL_WS_YOLU = "/ws";

type Dinleyici = (...argumanlar: never[]) => void;

export interface Tasima {
  readonly connected: boolean;
  on(ad: string, f: Dinleyici): void;
  off(ad: string, f: Dinleyici): void;
  emit(ad: string, ...argumanlar: unknown[]): void;
  disconnect(): void;
}

/** emit argümanlarını (veri, geri çağırma) olarak ayırır; Socket.IO ile aynı kural. */
export function argumanlariAyir(argumanlar: unknown[]): { veri?: unknown; geri?: (y: Yanit) => void } {
  const son = argumanlar[argumanlar.length - 1];
  const geri = typeof son === "function" ? (son as (y: Yanit) => void) : undefined;
  const veri = geri ? (argumanlar.length > 1 ? argumanlar[0] : undefined) : argumanlar[0];
  return { veri, geri };
}

class DinleyiciKumesi {
  private readonly harita = new Map<string, Set<Dinleyici>>();
  ekle(ad: string, f: Dinleyici) {
    let k = this.harita.get(ad);
    if (!k) this.harita.set(ad, (k = new Set()));
    k.add(f);
  }
  sil(ad: string, f: Dinleyici) {
    this.harita.get(ad)?.delete(f);
  }
  yay(ad: string, veri?: unknown) {
    for (const f of [...(this.harita.get(ad) ?? [])]) (f as (v?: unknown) => void)(veri);
  }
}

/** Tarayıcının (veya Node 22'nin) WebSocket'inin kullandığımız kısmı. */
interface WsBenzeri {
  readonly readyState: number;
  onopen: ((e: unknown) => void) | null;
  onclose: ((e: unknown) => void) | null;
  onerror: ((e: unknown) => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
  send(veri: string): void;
  close(): void;
}

type WsYapici = new (adres: string) => WsBenzeri;

/** Düz WebSocket üzerinden, kendiliğinden yeniden bağlanan hafif soket. */
export class HafifSoket implements Tasima {
  private ws?: WsBenzeri;
  private readonly dinleyiciler = new DinleyiciKumesi();
  private readonly bekleyen = new Map<number, (y: Yanit) => void>();
  private sayac = 0;
  private bekleme = 500;
  private kapatildi = false;
  private zamanlayici?: ReturnType<typeof setTimeout>;
  connected = false;

  constructor(
    private readonly adres: string,
    private readonly Yapici: WsYapici = (globalThis as unknown as { WebSocket: WsYapici }).WebSocket,
  ) {
    this.baglan();
  }

  private baglan(): void {
    if (this.kapatildi) return;
    const ws = new this.Yapici(this.adres);
    this.ws = ws;
    ws.onopen = () => {
      this.connected = true;
      this.bekleme = 500;
      this.dinleyiciler.yay("connect");
    };
    ws.onmessage = (e) => {
      let m: SunucuMesaji;
      try {
        m = JSON.parse(String(e.data)) as SunucuMesaji;
      } catch {
        return;
      }
      if ("ack" in m) {
        const geri = this.bekleyen.get(m.ack);
        this.bekleyen.delete(m.ack);
        geri?.(m.veri);
      } else this.dinleyiciler.yay(m.ad, m.veri);
    };
    ws.onerror = () => {};
    ws.onclose = () => {
      if (this.ws !== ws) return;
      const bagliydi = this.connected;
      this.connected = false;
      for (const geri of this.bekleyen.values()) geri({ tamam: false, hata: "Bağlantı koptu" });
      this.bekleyen.clear();
      if (bagliydi) this.dinleyiciler.yay("disconnect");
      if (!this.kapatildi) {
        this.zamanlayici = setTimeout(() => this.baglan(), this.bekleme);
        this.bekleme = Math.min(this.bekleme * 2, 5_000);
      }
    };
  }

  on(ad: string, f: Dinleyici): void {
    this.dinleyiciler.ekle(ad, f);
  }

  off(ad: string, f: Dinleyici): void {
    this.dinleyiciler.sil(ad, f);
  }

  emit(ad: string, ...argumanlar: unknown[]): void {
    const { veri, geri } = argumanlariAyir(argumanlar);
    if (!this.ws || !this.connected) {
      geri?.({ tamam: false, hata: "Bağlantı yok, yeniden bağlanılıyor" });
      return;
    }
    const m: IstemciMesaji = { ad, veri };
    if (geri) {
      m.ack = ++this.sayac;
      this.bekleyen.set(m.ack, geri);
    }
    this.ws.send(JSON.stringify(m));
  }

  disconnect(): void {
    this.kapatildi = true;
    clearTimeout(this.zamanlayici);
    const ws = this.ws;
    this.ws = undefined;
    if (this.connected) {
      this.connected = false;
      this.dinleyiciler.yay("disconnect");
    }
    ws?.close();
  }
}

/** Sunucu çekirdeğine (OdaYoneticisi oturumu) aynı süreçte bağlanan taşıma. */
export interface BellekOturumu {
  olay(ad: string, veri: unknown, yanitla?: (y: Yanit) => void): void;
  kapandi(): void;
}

export class BellekTasima implements Tasima {
  private readonly dinleyiciler = new DinleyiciKumesi();
  private oturum?: BellekOturumu;
  connected = false;

  /** `oturumAc`, sunucudan bu istemciye mesaj gönderecek fonksiyonu alır, bir oturum döner. */
  constructor(oturumAc: (gonder: (ad: string, veri: unknown) => void) => BellekOturumu) {
    // Mesajlar kopyalanır ve bir sonraki adımda iletilir: ağ üzerindeki davranışın aynısı.
    const kopya = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));
    this.oturum = oturumAc((ad, veri) => {
      const v = kopya(veri);
      queueMicrotask(() => this.dinleyiciler.yay(ad, v));
    });
    queueMicrotask(() => {
      this.connected = true;
      this.dinleyiciler.yay("connect");
    });
    this.kopya = kopya;
  }

  private readonly kopya: <T>(v: T) => T;

  on(ad: string, f: Dinleyici): void {
    this.dinleyiciler.ekle(ad, f);
  }

  off(ad: string, f: Dinleyici): void {
    this.dinleyiciler.sil(ad, f);
  }

  emit(ad: string, ...argumanlar: unknown[]): void {
    const { veri, geri } = argumanlariAyir(argumanlar);
    const oturum = this.oturum;
    if (!oturum) {
      geri?.({ tamam: false, hata: "Bağlantı yok" });
      return;
    }
    const v = this.kopya(veri);
    queueMicrotask(() => oturum.olay(ad, v, geri ? (y) => queueMicrotask(() => geri(y)) : undefined));
  }

  disconnect(): void {
    this.oturum?.kapandi();
    this.oturum = undefined;
    if (this.connected) {
      this.connected = false;
      this.dinleyiciler.yay("disconnect");
    }
  }
}

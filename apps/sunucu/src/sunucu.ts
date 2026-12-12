/**
 * HTTP + Socket.IO sunucusu. İstemci dosyalarını da sunar; veritabanı yok, odalar bellekte.
 */
import { randomInt } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve, sep } from "node:path";
import type { Icerik } from "@yol/motor";
import type { IstemciOlaylari, SunucuOlaylari, Yanit } from "@yol/protokol";
import { Server } from "socket.io";
import { guvenli, Oda, OdaHatasi, VARSAYILAN_SURELER, type Sureler } from "./oda";

export const KOD_ALFABESI = "ABCDEFGHJKLMNPRSTUVYZ";
const BOS_ODA_OMRU_MS = 30 * 60_000;

export interface SunucuSecenekleri {
  icerik: Icerik;
  port?: number;
  /** Derlenmiş istemci (apps/istemci/dist). Yoksa yalnızca socket sunulur. */
  istemciDizini?: string;
  sureler?: Partial<Sureler>;
  sessiz?: boolean;
}

export interface CalisanSunucu {
  port: number;
  odaSayisi: () => number;
  kapat: () => Promise<void>;
}

interface SoketVerisi {
  oyuncuId?: string;
  kod?: string;
}

const TURLER: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
};

function statikSunucu(dizin: string | undefined) {
  const kok = dizin && existsSync(join(dizin, "index.html")) ? resolve(dizin) : undefined;
  const index = kok ? readFileSync(join(kok, "index.html")) : undefined;
  return (istek: IncomingMessage, yanit: ServerResponse) => {
    const yol = decodeURIComponent((istek.url ?? "/").split("?")[0] ?? "/");
    if (yol === "/saglik") {
      yanit.writeHead(200, { "content-type": "text/plain" }).end("tamam");
      return;
    }
    if (!kok || !index) {
      yanit.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("İstemci derlenmemiş. pnpm build çalıştırın.");
      return;
    }
    const hedef = normalize(join(kok, yol));
    if ((hedef === kok || hedef.startsWith(kok + sep)) && existsSync(hedef) && statSync(hedef).isFile()) {
      const uzun = yol.startsWith("/assets/");
      yanit.writeHead(200, {
        "content-type": TURLER[extname(hedef)] ?? "application/octet-stream",
        "cache-control": uzun ? "public, max-age=31536000, immutable" : "no-cache",
      });
      yanit.end(readFileSync(hedef));
      return;
    }
    yanit.writeHead(200, { "content-type": TURLER[".html"], "cache-control": "no-cache" }).end(index);
  };
}

export function odaKoduUret(mevcut: (kod: string) => boolean): string {
  for (let deneme = 0; deneme < 1000; deneme++) {
    let kod = "";
    for (let i = 0; i < 4; i++) kod += KOD_ALFABESI[randomInt(KOD_ALFABESI.length)];
    if (!mevcut(kod)) return kod;
  }
  throw new Error("Boş oda kodu bulunamadı");
}

function kimlikGecerli(id: unknown): id is string {
  return typeof id === "string" && /^[a-zA-Z0-9-]{8,64}$/.test(id) && !id.startsWith("bot-");
}

export function sunucuBaslat(secenekler: SunucuSecenekleri): Promise<CalisanSunucu> {
  const sureler: Sureler = { ...VARSAYILAN_SURELER, ...secenekler.sureler };
  const odalar = new Map<string, Oda>();
  const http = createServer(statikSunucu(secenekler.istemciDizini));
  const io = new Server<IstemciOlaylari, SunucuOlaylari, Record<string, never>, SoketVerisi>(http, {
    cors: { origin: true },
    pingInterval: 10_000,
    pingTimeout: 8_000,
    maxHttpBufferSize: 16_000,
  });

  const yayinla = (oda: Oda) => {
    for (const id of oda.oyuncuKimlikleri()) {
      io.to(`oyuncu:${oda.kod}:${id}`).emit("durum", oda.gorunum(id));
    }
  };

  const odaAl = (veri: SoketVerisi): Oda => {
    const oda = veri.kod ? odalar.get(veri.kod) : undefined;
    if (!oda || !veri.oyuncuId) throw new OdaHatasi("Bir odada değilsin");
    return oda;
  };

  io.on("connection", (soket) => {
    const odayaBagla = async (oda: Oda, oyuncuId: string) => {
      const onceki = soket.data;
      if (onceki.kod && onceki.oyuncuId && (onceki.kod !== oda.kod || onceki.oyuncuId !== oyuncuId)) {
        await soket.leave(`oyuncu:${onceki.kod}:${onceki.oyuncuId}`);
      }
      soket.data.kod = oda.kod;
      soket.data.oyuncuId = oyuncuId;
      await soket.join(`oyuncu:${oda.kod}:${oyuncuId}`);
      soket.emit("durum", oda.gorunum(oyuncuId));
    };

    soket.on("oda:olustur", (veri, cb) => {
      const yanitla = typeof cb === "function" ? cb : () => {};
      let oda: Oda | undefined;
      const y: Yanit = guvenli(() => {
        if (!kimlikGecerli(veri?.oyuncuId)) throw new OdaHatasi("Cihaz kimliği geçersiz");
        const kod = odaKoduUret((k) => odalar.has(k));
        oda = new Oda(kod, veri.oyuncuId, veri.ad, secenekler.icerik, sureler, yayinla);
        odalar.set(kod, oda);
      });
      if (oda) {
        void odayaBagla(oda, veri.oyuncuId).then(() => yanitla({ ...y, kod: oda!.kod }));
      } else yanitla(y);
    });

    soket.on("oda:katil", (veri, cb) => {
      const yanitla = typeof cb === "function" ? cb : () => {};
      const kod = typeof veri?.kod === "string" ? veri.kod.trim().toLocaleUpperCase("tr-TR") : "";
      const oda = odalar.get(kod);
      const y = guvenli(() => {
        if (!kimlikGecerli(veri?.oyuncuId)) throw new OdaHatasi("Cihaz kimliği geçersiz");
        if (!oda) throw new OdaHatasi("Bu kodla bir oda bulunamadı");
        oda.katil(veri.oyuncuId, veri.ad);
      });
      if (y.tamam && oda) void odayaBagla(oda, veri.oyuncuId).then(() => yanitla({ ...y, kod }));
      else yanitla(y);
    });

    const islem = (is: (oda: Oda, id: string) => void) => () => {
      const y = guvenli(() => {
        const oda = odaAl(soket.data);
        is(oda, soket.data.oyuncuId!);
      });
      if (!y.tamam && y.hata) soket.emit("bildirim", { metin: y.hata });
    };

    soket.on("oda:ayar", (veri) => islem((oda, id) => oda.ayarDegistir(id, Number(veri?.turSayisi)))());
    soket.on("oda:botEkle", islem((oda, id) => oda.botEkle(id)));
    soket.on("oda:botCikar", islem((oda, id) => oda.botCikar(id)));
    soket.on("oyun:hazir", islem((oda, id) => oda.hazirim(id)));
    soket.on("oyun:devam", islem((oda, id) => oda.devam(id)));
    soket.on("oyun:lobiyeDon", islem((oda, id) => oda.lobiyeDon(id)));
    soket.on("oda:ayril", () => {
      islem((oda, id) => oda.ayril(id))();
      const { kod, oyuncuId } = soket.data;
      if (kod && oyuncuId) void soket.leave(`oyuncu:${kod}:${oyuncuId}`);
      soket.data = {};
    });
    soket.on("oyun:baslat", (cb) => {
      const y = guvenli(() => odaAl(soket.data).baslat(soket.data.oyuncuId!));
      if (typeof cb === "function") cb(y);
    });
    soket.on("oyun:hamle", (veri, cb) => {
      const y = guvenli(() => odaAl(soket.data).hamle(soket.data.oyuncuId!, veri?.kartId, veri?.hedefId));
      if (typeof cb === "function") cb(y);
    });

    soket.on("disconnect", async () => {
      const { kod, oyuncuId } = soket.data;
      if (!kod || !oyuncuId) return;
      const oda = odalar.get(kod);
      if (!oda) return;
      // Aynı oyuncunun başka açık sekmesi varsa bağlı saymaya devam et.
      const kalan = await io.in(`oyuncu:${kod}:${oyuncuId}`).fetchSockets();
      if (kalan.length === 0) oda.baglantiKoptu(oyuncuId);
    });
  });

  const temizlik = setInterval(() => {
    const simdi = Date.now();
    for (const [kod, oda] of odalar) {
      if (!oda.bagliInsanVarMi() && simdi - oda.sonEtkinlik > BOS_ODA_OMRU_MS) {
        oda.kapat();
        odalar.delete(kod);
      }
    }
  }, 60_000);
  temizlik.unref();

  return new Promise((coz) => {
    http.listen(secenekler.port ?? 3000, () => {
      const port = (http.address() as AddressInfo).port;
      if (!secenekler.sessiz) console.log(`Yol Hikâyesi sunucusu: http://localhost:${port}`);
      coz({
        port,
        odaSayisi: () => odalar.size,
        kapat: async () => {
          clearInterval(temizlik);
          for (const oda of odalar.values()) oda.kapat();
          odalar.clear();
          await io.close();
        },
      });
    });
  });
}

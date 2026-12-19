/**
 * HTTP + Socket.IO sunucusu. İstemci dosyalarını da sunar; veritabanı yok, odalar bellekte.
 * Oda mantığı @yol/oda paketinde; burası yalnızca Socket.IO taşımasını bağlar.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, resolve, sep } from "node:path";
import type { Icerik } from "@yol/motor";
import { OdaYoneticisi, type Sureler } from "@yol/oda";
import type { Yanit } from "@yol/protokol";
import { Server } from "socket.io";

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
  ".woff2": "font/woff2",
  ".woff": "font/woff",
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

export function sunucuBaslat(secenekler: SunucuSecenekleri): Promise<CalisanSunucu> {
  const yonetici = new OdaYoneticisi(secenekler.icerik, { yayinAraligiMs: 120, ...secenekler.sureler });
  const http = createServer(statikSunucu(secenekler.istemciDizini));
  const io = new Server(http, {
    cors: { origin: true },
    pingInterval: 10_000,
    pingTimeout: 8_000,
    maxHttpBufferSize: 16_000,
  });

  io.on("connection", (soket) => {
    const oturum = yonetici.oturumAc({ gonder: (ad, veri) => soket.emit(ad, veri) });
    soket.onAny((ad: string, ...argumanlar: unknown[]) => {
      const son = argumanlar[argumanlar.length - 1];
      const geri = typeof son === "function" ? (son as (y: Yanit) => void) : undefined;
      const veri = geri ? (argumanlar.length > 1 ? argumanlar[0] : undefined) : argumanlar[0];
      oturum.olay(ad, veri, geri);
    });
    soket.on("disconnect", () => oturum.kapandi());
  });

  const temizlik = setInterval(() => yonetici.temizle(BOS_ODA_OMRU_MS), 60_000);
  temizlik.unref();

  return new Promise((coz) => {
    http.listen(secenekler.port ?? 3000, () => {
      const port = (http.address() as AddressInfo).port;
      if (!secenekler.sessiz) console.log(`Yol Hikâyesi sunucusu: http://localhost:${port}`);
      coz({
        port,
        odaSayisi: () => yonetici.odaSayisi(),
        kapat: async () => {
          clearInterval(temizlik);
          yonetici.kapat();
          await io.close();
        },
      });
    });
  });
}

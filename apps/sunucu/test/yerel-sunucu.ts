/**
 * Oda sahibinin telefonundaki yerel sunucunun Node'daki benzeri.
 * Telefonda Android eklentisi (YerelSunucu.java) web dosyalarını sunar ve WebSocket çerçevelerini
 * WebView'e taşır; WebView'deki `metinKoprusu` da OdaYoneticisi'ne iletir. Burada aynı köprüyü
 * `ws` sunucusu besliyor; böylece istemci protokolü ve oda çekirdeği telefon olmadan uçtan uca denenebiliyor.
 * `statikDizin` verilirse Java tarafı gibi istemci dosyalarını da sunar ve index.html'e
 * `window.YOL_YEREL=1` ekler.
 */
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";
import type { Icerik } from "@yol/motor";
import { metinKoprusu, OdaYoneticisi, type Sureler } from "@yol/oda";
import { BellekTasima, YEREL_WS_YOLU } from "@yol/protokol";
import { WebSocketServer } from "ws";

export interface YerelSunucu {
  url: string;
  yonetici: OdaYoneticisi;
  /** Oda sahibinin kendi ekranının kullandığı bellek bağlantısı. */
  bellekTasima(): BellekTasima;
  kapat(): Promise<void>;
}

const TURLER: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

export function yerelSunucuBaslat(
  icerik: Icerik,
  sureler: Partial<Sureler>,
  secenekler: { statikDizin?: string } = {},
): Promise<YerelSunucu> {
  const yonetici = new OdaYoneticisi(icerik, sureler);
  const http = createServer((istek, yanit) => {
    const dizin = secenekler.statikDizin;
    if (!dizin) {
      yanit.writeHead(404).end();
      return;
    }
    const yol = new URL(istek.url ?? "/", "http://x").pathname;
    const dosya = normalize(join(dizin, yol));
    if (yol !== "/" && dosya.startsWith(dizin) && existsSync(dosya) && !dosya.endsWith("index.html")) {
      yanit.writeHead(200, { "content-type": TURLER[extname(dosya)] ?? "application/octet-stream" });
      yanit.end(readFileSync(dosya));
      return;
    }
    const html = readFileSync(join(dizin, "index.html"), "utf8").replace("</head>", "<script>window.YOL_YEREL=1</script></head>");
    yanit.writeHead(200, { "content-type": TURLER[".html"] });
    yanit.end(html);
  });
  const wss = new WebSocketServer({ server: http, path: YEREL_WS_YOLU });
  wss.on("connection", (ws) => {
    const kopru = metinKoprusu(yonetici, (metin) => ws.send(metin));
    ws.on("message", (veri) => kopru.mesaj(String(veri)));
    ws.on("close", () => kopru.kapandi());
  });
  return new Promise((coz) => {
    http.listen(0, "127.0.0.1", () => {
      const { port } = http.address() as AddressInfo;
      coz({
        url: `http://127.0.0.1:${port}`,
        yonetici,
        bellekTasima: () => new BellekTasima((gonder) => yonetici.oturumAc({ gonder })),
        kapat: () =>
          new Promise<void>((bitti) => {
            yonetici.kapat();
            for (const c of wss.clients) c.terminate();
            wss.close(() => http.close(() => bitti()));
          }),
      });
    });
  });
}

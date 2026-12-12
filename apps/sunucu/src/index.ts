import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { icerikDizininiBul, icerikYukle } from "@yol/motor/node";
import { sunucuBaslat } from "./sunucu";

const burasi = dirname(fileURLToPath(import.meta.url));

function istemciDizininiBul(): string | undefined {
  if (process.env.ISTEMCI_DIZINI) return resolve(process.env.ISTEMCI_DIZINI);
  for (const aday of [join(burasi, "../../istemci/dist"), join(process.cwd(), "apps/istemci/dist")]) {
    if (existsSync(join(aday, "index.html"))) return aday;
  }
  return undefined;
}

function sayi(ad: string): number | undefined {
  const v = process.env[ad];
  return v ? Number(v) : undefined;
}

const icerik = icerikYukle(icerikDizininiBul(process.cwd()));

await sunucuBaslat({
  icerik,
  port: sayi("PORT") ?? 3000,
  istemciDizini: istemciDizininiBul(),
  sureler: {
    ...(sayi("SECIM_SURESI_MS") ? { secimMs: sayi("SECIM_SURESI_MS") } : {}),
    ...(sayi("TANISMA_SURESI_MS") ? { tanismaMs: sayi("TANISMA_SURESI_MS") } : {}),
    ...(sayi("BOT_GECIKME_MS") ? { botGecikmeMs: sayi("BOT_GECIKME_MS") } : {}),
  },
});

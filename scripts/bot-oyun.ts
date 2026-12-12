/**
 * Uçtan uca bot oyunu: sunucuyu bu süreçte başlatır, 6 "telefon" (biri hiç basmıyor)
 * ve 2 sunucu botuyla tam bir oyun oynatır, destanı yazdırır, sorun varsa hata koduyla çıkar.
 *
 *   pnpm bot              # internet sunucusu (Socket.IO), varsayılan 7 tur
 *   pnpm bot -- 9         # 9 tur
 *   pnpm bot -- --yerel   # oda sahibinin telefonundaki yerel sunucu protokolü (bellek + düz WebSocket)
 */
import { icerikYukle } from "@yol/motor/node";
import { sunucuBaslat } from "@yol/sunucu";
import { OtomatikOyuncu } from "../apps/sunucu/test/otomatik-oyuncu";
import { yerelSunucuBaslat } from "../apps/sunucu/test/yerel-sunucu";

const turSayisi = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 7);
const yerel = process.argv.includes("--yerel");
const ADLAR = ["Ayşe", "Burak", "Cemre", "Doğan", "Elif", "Ufuk"];

function hata(mesaj: string): never {
  console.error(`✗ ${mesaj}`);
  process.exit(1);
}

const icerik = icerikYukle();
const sureler = { kadroMs: 300, yazMs: 1_200, oylaMs: 1_000, sonucMs: 300, botGecikmeMs: 50 };
let url: string;
let kapat: () => Promise<void>;
let hostTasima: ReturnType<Awaited<ReturnType<typeof yerelSunucuBaslat>>["bellekTasima"]> | undefined;
if (yerel) {
  const s = await yerelSunucuBaslat(icerik, sureler);
  url = s.url;
  kapat = s.kapat;
  hostTasima = s.bellekTasima();
} else {
  const s = await sunucuBaslat({ icerik, port: 0, sessiz: true, sureler });
  url = `http://localhost:${s.port}`;
  kapat = s.kapat;
}
const zamanAsimi = setTimeout(() => hata("oyun 2 dakikada bitmedi"), 120_000);

const oyuncular = ADLAR.map(
  (ad, i) =>
    new OtomatikOyuncu(url, ad, {
      pasif: i === ADLAR.length - 1,
      tasima: yerel ? "yerel" : "socketio",
      ozelTasima: i === 0 ? hostTasima : undefined,
    }),
);
const [host, ...digerleri] = oyuncular as [OtomatikOyuncu, ...OtomatikOyuncu[]];
const kod = await host.olustur();
for (const o of digerleri) {
  const y = await o.katil(kod);
  if (!y.tamam) hata(`${o.ad} katılamadı: ${y.hata}`);
}
host.gonder("oda:botEkle");
host.gonder("oda:botEkle");
host.gonder("oda:ayar", { turSayisi });
await host.bekle((g) => g.oyuncular.length === 8 && g.ayarlar.turSayisi === turSayisi);

const basla = await host.istek("oyun:baslat");
if (!basla.tamam) hata(`oyun başlamadı: ${basla.hata}`);
console.log(`Oda ${kod}: 6 telefon + 2 bot, ${turSayisi} tur, ${yerel ? "telefondaki yerel sunucu" : "internet sunucusu"}. Ufuk hiç basmıyor.\n`);

const sonlar = await Promise.all(oyuncular.map((o) => o.bekle((g) => g.faz === "final", 110_000)));
clearTimeout(zamanAsimi);

const final = sonlar[0]?.final;
if (!final) hata("final gelmedi");
if (final.siralama.length !== 8) hata(`sıralamada ${final.siralama.length} kişi var, 8 bekleniyordu`);
if (host.sonuclar.size < turSayisi - 1) hata(`${host.sonuclar.size} tur sonucu görüldü, ${turSayisi} bekleniyordu`);
for (const satir of final.destan) if (/\{ad\}|\{cevap\}|___/.test(satir)) hata(`açık kalmış kalıp: ${satir}`);
for (const s of sonlar) if (JSON.stringify(s.final?.destan) !== JSON.stringify(final.destan)) hata("oyuncular farklı destan gördü");
for (const o of oyuncular) {
  const reddedilen = o.bildirimler.filter((b) => b.includes("reddedildi"));
  if (reddedilen.length) hata(`${o.ad}: ${reddedilen.join(", ")}`);
}

const ad = (id: string) => sonlar[0]!.oyuncular.find((o) => o.id === id)?.ad ?? id;
console.log("Destan:");
for (const satir of final.destan) console.log(`  ${satir}`);
console.log("\nÖdüller:");
for (const o of final.oduller) console.log(`  ${o.emoji} ${o.baslik}: ${ad(o.oyuncuId)} (${o.aciklama})`);
console.log("\nSıralama:");
final.siralama.forEach((id, i) => console.log(`  ${i + 1}. ${ad(id)} ${sonlar[0]!.oyuncular.find((o) => o.id === id)?.puan ?? 0} puan`));
console.log("\n✓ Bot oyunu sorunsuz bitti.");

for (const o of oyuncular) o.kapat();
await kapat();
process.exit(0);

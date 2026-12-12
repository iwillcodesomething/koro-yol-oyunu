/**
 * Uçtan uca bot oyunu: sunucuyu bu süreçte başlatır, 6 "telefon" (biri hiç basmıyor)
 * ve 2 sunucu botuyla önce bir Hain Kim, sonra iki takımlı bir Şarkı Savaşı oynatır.
 * Sorun varsa hata koduyla çıkar.
 *
 *   pnpm bot              # internet sunucusu (Socket.IO)
 *   pnpm bot -- --yerel   # oda sahibinin telefonundaki yerel sunucu protokolü (bellek + düz WebSocket)
 */
import { icerikYukle } from "@yol/motor/node";
import type { Mod, OdaGorunumu } from "@yol/protokol";
import { sunucuBaslat } from "@yol/sunucu";
import { OtomatikOyuncu } from "../apps/sunucu/test/otomatik-oyuncu";
import { yerelSunucuBaslat } from "../apps/sunucu/test/yerel-sunucu";

const yerel = process.argv.includes("--yerel");
const ADLAR = ["Ayşe", "Burak", "Cemre", "Doğan", "Elif", "Ufuk"];
const EL = 4;

function hata(mesaj: string): never {
  console.error(`✗ ${mesaj}`);
  process.exit(1);
}

const icerik = icerikYukle();
const sureler = {
  anonsMs: 150,
  kartMs: 1_000,
  ipucuMs: 1_000,
  oyMs: 1_000,
  tahminMs: 800,
  acilisMs: 200,
  siraMs: 800,
  hakemMs: 600,
  mirildanMs: 900,
  sarkiAcilisMs: 200,
  botGecikmeMs: 40,
};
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
const zamanAsimi = setTimeout(() => hata("oyunlar 3 dakikada bitmedi"), 180_000);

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
await host.bekle((g) => g.oyuncular.length === 8);
console.log(`Oda ${kod}: 6 telefon + 2 bot, ${yerel ? "telefondaki yerel sunucu" : "internet sunucusu"}. Ufuk hiç basmıyor.`);

const ad = (g: OdaGorunumu, id: string) => g.oyuncular.find((o) => o.id === id)?.ad ?? id;

async function oyna(mod: Mod, grupSayisi: number): Promise<OdaGorunumu> {
  host.acilislar.clear();
  host.gonder("oda:ayar", { mod, grupSayisi, elSayisi: EL });
  await host.bekle((g) => g.ayarlar.mod === mod && g.ayarlar.grupSayisi === grupSayisi && g.ayarlar.elSayisi === EL);
  if (grupSayisi > 1) host.gonder("oda:karistir");
  const basla = await host.istek("oyun:baslat");
  if (!basla.tamam) hata(`${mod} başlamadı: ${basla.hata}`);
  const sonlar = await Promise.all(oyuncular.map((o) => o.bekle((g) => g.faz === "final", 150_000)));
  const g = sonlar[0]!;
  const final = g.final;
  if (!final || final.mod !== mod) hata(`${mod}: final gelmedi`);
  if (final.siralama.length !== 8) hata(`sıralamada ${final.siralama.length} kişi var, 8 bekleniyordu`);
  if (host.acilislar.size !== EL) hata(`${mod}: ${host.acilislar.size} el açılışı görüldü, ${EL} bekleniyordu`);
  for (const s of sonlar) if (JSON.stringify(s.final?.siralama) !== JSON.stringify(final.siralama)) hata("oyuncular farklı sıralama gördü");
  for (const o of oyuncular) {
    const reddedilen = o.bildirimler.filter((b) => b.includes("reddedildi"));
    if (reddedilen.length) hata(`${o.ad}: ${reddedilen.join(", ")}`);
  }
  return g;
}

const hain = await oyna("hain", 1);
console.log("\nHain Kim:");
for (const [no, a] of host.acilislar) {
  const s = a.hain!.sonuclar![0]!;
  const yakalandi = s.yakalananlar.length > 0;
  console.log(`  El ${no}: "${s.kelime}" (${s.kategori}), hain ${s.hainler.map((h) => ad(a, h)).join(", ")} ${yakalandi ? "yakalandı" : "kaçtı"}`);
}
for (const o of hain.final!.oduller) console.log(`  ${o.emoji} ${o.baslik}: ${ad(hain, o.oyuncuId)}`);

host.gonder("oyun:lobiyeDon");
await Promise.all(oyuncular.map((o) => o.bekle((g) => g.faz === "lobi")));

const sarki = await oyna("sarki", 2);
console.log("\nŞarkı Savaşı:");
for (const [no, a] of host.acilislar) {
  const s = a.sarki!;
  const kazanan = s.kazananlar?.map((t) => ["Kırmızılar", "Maviler", "Sarılar", "Yeşiller"][t]).join(", ") || "kimse";
  console.log(`  El ${no} (${s.tur === "kelime" ? `"${s.kelime}"` : "mırıldan"}): kazanan ${kazanan}`);
}
console.log(`  Takım puanları: ${sarki.takimPuanlari.join(" - ")}`);

clearTimeout(zamanAsimi);
console.log("\n✓ İki oyun da sorunsuz bitti.");
for (const o of oyuncular) o.kapat();
await kapat();
process.exit(0);

/**
 * Uçtan uca bot oyunu: sunucuyu bu süreçte başlatır, 6 "telefon" (biri hiç basmıyor)
 * ve 2 sunucu botuyla tam bir oyun oynatır, hikâyeyi yazdırır, sorun varsa hata koduyla çıkar.
 *
 *   pnpm bot              # internet sunucusu (Socket.IO), varsayılan 6 tur
 *   pnpm bot -- 8         # 8 tur
 *   pnpm bot -- --yerel   # oda sahibinin telefonundaki yerel sunucu protokolü (bellek + düz WebSocket)
 */
import { icerikYukle } from "@yol/motor/node";
import { sunucuBaslat } from "@yol/sunucu";
import { OtomatikOyuncu } from "../apps/sunucu/test/otomatik-oyuncu";
import { yerelSunucuBaslat } from "../apps/sunucu/test/yerel-sunucu";

const turSayisi = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 6);
const yerel = process.argv.includes("--yerel");
const ADLAR = ["Ayşe", "Burak", "Cemre", "Doğan", "Elif", "Ufuk"];

function hata(mesaj: string): never {
  console.error(`✗ ${mesaj}`);
  process.exit(1);
}

const icerik = icerikYukle();
const sureler = { tanismaMs: 1_500, secimMs: 1_500, botGecikmeMs: 50 };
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
console.log(`Oda ${kod}: 6 telefon + 2 bot, ${turSayisi} tur, ${yerel ? "telefondaki yerel sunucu" : "internet sunucusu"}. Ufuk hiç basmıyor (süre dolunca sunucu seçer).\n`);

const sonlar = await Promise.all(oyuncular.map((o) => o.bekle((g) => g.faz === "bitti", 110_000)));
clearTimeout(zamanAsimi);

const sonuc = sonlar[0]?.sonuc;
if (!sonuc) hata("sonuç gelmedi");
if (sonuc.siralama.length !== 8) hata(`sıralamada ${sonuc.siralama.length} kişi var, 8 bekleniyordu`);
const bolumler = sonuc.hikaye.filter((p) => p.tip === "bolum");
if (bolumler.length !== turSayisi) hata(`${bolumler.length} bölüm yazıldı, ${turSayisi} bekleniyordu`);
for (const p of sonuc.hikaye) if (/[#{}]/.test(p.metin)) hata(`açık kalmış şablon: ${p.metin}`);
for (const s of sonlar) if (s.sonuc?.final !== sonuc.final) hata("oyuncular farklı finaller gördü");
for (const o of oyuncular) {
  const reddedilen = o.bildirimler.filter((b) => b.startsWith("hamle reddedildi"));
  if (reddedilen.length) hata(`${o.ad}: ${reddedilen.join(", ")}`);
}

for (const p of sonuc.hikaye) {
  const etiket = p.tip === "bolum" ? `[${p.tur}. tur] ` : p.tip === "final" ? "[Final] " : "";
  console.log(`${etiket}${p.metin}\n`);
}
console.log("Sıralama:");
sonuc.siralama.forEach((s, i) => console.log(`  ${i + 1}. ${s.ad} (${s.karakter.arketip}) ${s.puan} puan${s.hedefTamam ? " · gizli hedef ✓" : ""}`));
console.log("\n✓ Bot oyunu sorunsuz bitti.");

for (const o of oyuncular) o.kapat();
await kapat();
process.exit(0);

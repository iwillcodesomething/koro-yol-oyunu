/**
 * "Bu telefonda oda aç": oyun sunucusu oda sahibinin telefonunda çalışır.
 * Ağ kısmı (HTTP + WebSocket) Android eklentisinde (YerelSunucu); oyun mantığı burada,
 * sunucuyla aynı @yol/oda kodunda. Oda sahibinin kendi ekranı sunucuya bellekten bağlanır.
 * Bu modül yalnızca uygulamada, oda açılırken yüklenir (ayrı parça).
 */
import { registerPlugin } from "@capacitor/core";
import { hamIcerikBirlestir, icerikDenetle } from "@yol/motor";
import { Defter, metinKoprusu, OdaYoneticisi } from "@yol/oda";
import { BellekTasima } from "@yol/protokol";
import dizi from "../../../content/dizi.json";
import kisilik from "../../../content/kisilik.json";
import koro from "../../../content/koro.json";
import sarkiKelimeleri from "../../../content/sarki-kelimeleri.json";
import sarkilar from "../../../content/sarkilar.json";
import emojiler from "../../../content/emojiler.json";
import { odayiUnut, soket } from "./baglanti";
import { yerelOdaGuncelle } from "./yerel-durum";

interface Adresler {
  calisiyor: boolean;
  port: number;
  adresler: string[];
}

interface YerelSunucuEklentisi {
  baslat(o: { port?: number }): Promise<Adresler>;
  durdur(): Promise<void>;
  adresler(): Promise<Adresler>;
  gonder(o: { id: string; metin: string }): Promise<void>;
  ekranAcik(o: { acik: boolean }): Promise<void>;
  addListener(ad: "baglanti", f: (o: { id: string; adres: string }) => void): Promise<unknown>;
  addListener(ad: "mesaj", f: (o: { id: string; metin: string }) => void): Promise<unknown>;
  addListener(ad: "kopma", f: (o: { id: string }) => void): Promise<unknown>;
  /** Android tarafı oda açıkken saniyede bir gönderir (arka planda bile). */
  addListener(ad: "tik", f: () => void): Promise<unknown>;
}

const YerelSunucu = registerPlugin<YerelSunucuEklentisi>("YerelSunucu");

function icerikOlustur() {
  // Sunucudaki yükleyiciyle aynı birleştirme ve denetim (packages/motor/src/node/yukleyici.ts).
  const sonuc = icerikDenetle(hamIcerikBirlestir({ dizi, kisilik, koro, sarkiKelimeleri, sarkilar, emojiler }));
  if (!sonuc.icerik) throw new Error(`İçerik geçersiz: ${sonuc.hatalar.slice(0, 3).join("; ")}`);
  return sonuc.icerik;
}

const DEFTER_ANAHTARI = "yol-defter";

let calisan: Promise<void> | undefined;
let zamanlayici: ReturnType<typeof setInterval> | undefined;

async function adresleriYenile() {
  const a = await YerelSunucu.adresler();
  yerelOdaGuncelle({ port: a.port, adresler: a.adresler });
}

async function kur(): Promise<void> {
  // Koronun gönderme defteri bu telefonda kalır; her yeni odada, her oyunda aynı defter.
  const defter = new Defter({
    oku: () => {
      const m = localStorage.getItem(DEFTER_ANAHTARI);
      return m ? (JSON.parse(m) as unknown) : [];
    },
    yaz: (kayitlar) => localStorage.setItem(DEFTER_ANAHTARI, JSON.stringify(kayitlar)),
  });
  const yonetici = new OdaYoneticisi(icerikOlustur(), { yayinAraligiMs: 120 }, defter);
  const kopruler = new Map<string, ReturnType<typeof metinKoprusu>>();
  await YerelSunucu.addListener("baglanti", ({ id }) => {
    kopruler.set(
      id,
      metinKoprusu(yonetici, (metin) => void YerelSunucu.gonder({ id, metin })),
    );
  });
  await YerelSunucu.addListener("mesaj", ({ id, metin }) => kopruler.get(id)?.mesaj(metin));
  await YerelSunucu.addListener("kopma", ({ id }) => {
    kopruler.get(id)?.kapandi();
    kopruler.delete(id);
  });
  // Uygulama arka plandayken WebView zamanlayıcıları yavaşlayabilir; Android'in saniyelik "tik"i
  // süresi geçen fazları yürütür, oyun ev sahibinin ekranı kapalıyken de akar.
  await YerelSunucu.addListener("tik", () => yonetici.zamanKontrol());
  const a = await YerelSunucu.baslat({ port: 8080 });
  yerelOdaGuncelle({ port: a.port, adresler: a.adresler });
  // Hotspot oda açıldıktan sonra açılabilir: adresleri ara ara yenile.
  zamanlayici = setInterval(() => void adresleriYenile().catch(() => {}), 5000);
  setInterval(() => yonetici.temizle(30 * 60_000), 60_000);
  await YerelSunucu.ekranAcik({ acik: true }).catch(() => {});
  odayiUnut();
  soket.kullan(new BellekTasima((gonder) => yonetici.oturumAc({ gonder })));
}

/** Yerel sunucuyu (bir kez) başlatır ve bu ekranı ona bağlar. */
export function yerelOdaHazirla(): Promise<void> {
  calisan ??= kur().catch((e: unknown) => {
    calisan = undefined;
    if (zamanlayici) clearInterval(zamanlayici);
    throw e;
  });
  return calisan;
}

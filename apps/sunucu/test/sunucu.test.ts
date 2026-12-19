import { icerikYukle } from "@yol/motor/node";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { adTemizle, kufurluMu } from "@yol/oda";
import { sunucuBaslat, type CalisanSunucu } from "../src/sunucu";
import { OtomatikOyuncu } from "./otomatik-oyuncu";

let icerik: ReturnType<typeof icerikYukle>;
let sunucu: CalisanSunucu | undefined;
const istemciler: OtomatikOyuncu[] = [];

beforeAll(() => {
  icerik = icerikYukle();
});

afterEach(async () => {
  for (const i of istemciler.splice(0)) i.kapat();
  await sunucu?.kapat();
  sunucu = undefined;
});

async function baslat() {
  sunucu = await sunucuBaslat({
    icerik,
    port: 0,
    sessiz: true,
    sureler: { secimMs: 400, sonucMs: 40, anonsMs: 30, siraMs: 400, hakemMs: 300, mirildanMs: 300, sarkiAcilisMs: 40, botGecikmeMs: 10 },
  });
  return `http://localhost:${sunucu.port}`;
}

function oyuncu(url: string, ad: string, pasif = false) {
  const o = new OtomatikOyuncu(url, ad, { pasif });
  istemciler.push(o);
  return o;
}

describe("küfür filtresi", () => {
  it("normal adları geçirir", () => {
    for (const ad of ["Ayşe", "Mehmet", "Amina", "Sıkıcı Selim", "Bora", "Gökçe"]) expect(kufurluMu(ad)).toBe(false);
  });
  it("kaba adları yakalar", () => {
    for (const ad of ["salak", "Aptal Ali", "s.i.k.t.i.r", "OROSPU"]) expect(kufurluMu(ad)).toBe(true);
  });
  it("adı kırpar ve boşlukları toplar", () => {
    expect(adTemizle("   Ay   şe  ")).toBe("Ay şe");
    expect(() => adTemizle("")).toThrow();
    expect(() => adTemizle("salak")).toThrow();
  });
});

describe("oda", () => {
  it("yanlış kodla katılmayı reddeder", async () => {
    const url = await baslat();
    const a = oyuncu(url, "Ayşe");
    const y = await a.katil("ZZZZ");
    expect(y.tamam).toBe(false);
  });

  it("aynı ada numara ekler, 3 kişiden az başlatmaz", async () => {
    const url = await baslat();
    const host = oyuncu(url, "Ayşe");
    const kod = await host.olustur();
    expect(kod).toMatch(/^[A-Z]{4}$/);
    const ikinci = oyuncu(url, "ayşe");
    expect((await ikinci.katil(kod)).tamam).toBe(true);
    const g = await host.bekle((g) => g.oyuncular.length === 2);
    expect(g.oyuncular.map((o) => o.ad)).toEqual(["Ayşe", "ayşe 2"]);
    const y = await host.istek("oyun:baslat");
    expect(y.tamam).toBe(false);
  });

  it("bağlantısı kopan oyuncu aynı kimlikle geri döner", async () => {
    const url = await baslat();
    const host = oyuncu(url, "Ayşe");
    const kod = await host.olustur();
    const burak = oyuncu(url, "Burak");
    await burak.katil(kod);
    await host.bekle((g) => g.oyuncular.length === 2);
    burak.kapat();
    await host.bekle((g) => g.oyuncular.some((o) => o.ad === "Burak" && !o.bagli));
    const yeni = new OtomatikOyuncu(url, "Burak", { oyuncuId: burak.oyuncuId });
    istemciler.push(yeni);
    expect((await yeni.katil(kod)).tamam).toBe(true);
    const g = await host.bekle((g) => g.oyuncular.some((o) => o.ad === "Burak" && o.bagli));
    expect(g.oyuncular).toHaveLength(2);
  });

  it("Yol Hikâyesi: dört kişilik oyun (biri hiç basmasa da) sonuna kadar oynanır", async () => {
    const url = await baslat();
    const host = oyuncu(url, "Ayşe");
    const kod = await host.olustur();
    const digerleri = [oyuncu(url, "Burak"), oyuncu(url, "Cem"), oyuncu(url, "Deniz", true)];
    for (const d of digerleri) expect((await d.katil(kod)).tamam).toBe(true);
    host.gonder("oda:ayar", { mod: "hikaye", elSayisi: 5 });
    await host.bekle((g) => g.oyuncular.length === 4 && g.ayarlar.elSayisi === 5);
    expect((await host.istek("oyun:baslat")).tamam).toBe(true);
    const sonlar = await Promise.all([host, ...digerleri].map((o) => o.bekle((g) => g.faz === "final")));
    const final = sonlar[0]!.final!;
    expect(final.siralama).toHaveLength(4);
    for (const s of sonlar) expect(s.final!.siralama).toEqual(final.siralama);
    for (const o of [host, ...digerleri]) expect(o.bildirimler.filter((b) => b.includes("reddedildi"))).toEqual([]);
    // 5 sahne; doruktaki kararın devamı varsa bir "bis" sahnesi daha.
    const sayfa = final.hikaye!.sayfalar.length;
    expect([5, 6]).toContain(sayfa);
    expect(host.acilislar.size).toBe(sayfa);
    for (const a of host.acilislar.values()) expect(a.hikaye?.sonuc?.satir.length).toBeGreaterThan(0);
    expect(final.hikaye?.son.satirlar.length).toBeGreaterThanOrEqual(2);
  });

  it("Şarkı Savaşı: iki takım botlarla sonuna kadar oynanır, lobiye dönülür", async () => {
    const url = await baslat();
    const host = oyuncu(url, "Ayşe");
    const kod = await host.olustur();
    const burak = oyuncu(url, "Burak");
    await burak.katil(kod);
    for (let i = 0; i < 4; i++) host.gonder("oda:botEkle");
    host.gonder("oda:ayar", { mod: "sarki", grupSayisi: 2, elSayisi: 4 });
    await host.bekle((g) => g.oyuncular.length === 6 && g.ayarlar.grupSayisi === 2);
    host.gonder("oda:karistir");
    expect((await host.istek("oyun:baslat")).tamam).toBe(true);
    const g = await host.bekle((g) => g.faz === "final");
    expect(g.final!.takimSiralama).toHaveLength(2);
    expect(host.acilislar.size).toBe(4);
    host.gonder("oyun:lobiyeDon");
    const lobi = await host.bekle((g) => g.faz === "lobi");
    expect(lobi.oyuncular.every((o) => o.puan === 0)).toBe(true);
  });
});

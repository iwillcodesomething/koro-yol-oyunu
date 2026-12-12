import { icerikYukle } from "@yol/motor/node";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { kufurluMu } from "../src/kufur";
import { adTemizle } from "../src/oda";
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
    sureler: { tanismaMs: 300, secimMs: 400, botGecikmeMs: 10 },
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

  it("aynı ada numara ekler, 4 kişiden az başlatmaz", async () => {
    const url = await baslat();
    const host = oyuncu(url, "Ayşe");
    const kod = await host.olustur();
    expect(kod).toMatch(/^[A-Z]{4}$/);
    const ikinci = oyuncu(url, "ayşe");
    expect((await ikinci.katil(kod)).tamam).toBe(true);
    const g = await host.bekle((g) => g.oyuncular.length === 2);
    expect(g.oyuncular.map((o) => o.ad)).toEqual(["Ayşe", "ayşe 2"]);
    const y = await host.soket.emitWithAck("oyun:baslat");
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
    const yeni = new OtomatikOyuncu(url, "Burak");
    istemciler.push(yeni);
    Object.defineProperty(yeni, "oyuncuId", { value: burak.oyuncuId });
    expect((await yeni.katil(kod)).tamam).toBe(true);
    const g = await host.bekle((g) => g.oyuncular.some((o) => o.ad === "Burak" && o.bagli));
    expect(g.oyuncular).toHaveLength(2);
  });

  it("dört kişilik bir oyunu (biri hiç basmasa da) sonuna kadar oynatır", async () => {
    const url = await baslat();
    const host = oyuncu(url, "Ayşe");
    const kod = await host.olustur();
    const digerleri = [oyuncu(url, "Burak"), oyuncu(url, "Cem"), oyuncu(url, "Deniz", true)];
    for (const d of digerleri) expect((await d.katil(kod)).tamam).toBe(true);
    host.soket.emit("oda:ayar", { turSayisi: 4 });
    await host.bekle((g) => g.oyuncular.length === 4 && g.ayarlar.turSayisi === 4);
    expect((await host.soket.emitWithAck("oyun:baslat")).tamam).toBe(true);

    const sonlar = await Promise.all([host, ...digerleri].map((o) => o.bekle((g) => g.faz === "bitti")));
    const sonuc = sonlar[0]!.sonuc!;
    expect(sonuc.siralama).toHaveLength(4);
    expect(sonuc.hikaye.filter((p) => p.tip === "bolum")).toHaveLength(4);
    const metin = sonuc.hikaye.map((p) => p.metin).join("\n");
    expect(metin).not.toMatch(/[#{}]/);
    expect(metin).toContain("Deniz");
    // Herkes aynı hikâyeyi görür; gizli hedefler ise yalnızca sahibine gösterilir.
    for (const s of sonlar) expect(s.sonuc!.final).toBe(sonuc.final);
    expect(host.son!.oyuncular.every((o) => !("gizliHedef" in (o.karakter ?? {})))).toBe(true);
  });

  it("botlarla doldurulan oda oynanır ve lobiye dönülebilir", async () => {
    const url = await baslat();
    const host = oyuncu(url, "Ayşe");
    await host.olustur();
    for (let i = 0; i < 3; i++) host.soket.emit("oda:botEkle");
    await host.bekle((g) => g.oyuncular.length === 4);
    host.soket.emit("oda:ayar", { turSayisi: 4 });
    await host.bekle((g) => g.ayarlar.turSayisi === 4);
    expect((await host.soket.emitWithAck("oyun:baslat")).tamam).toBe(true);
    await host.bekle((g) => g.faz === "bitti");
    host.soket.emit("oyun:lobiyeDon");
    const g = await host.bekle((g) => g.faz === "lobi");
    expect(g.oyuncular.every((o) => o.puan === 0)).toBe(true);
  });
});

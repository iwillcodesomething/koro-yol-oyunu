import { icerikYukle } from "@yol/motor/node";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { OtomatikOyuncu } from "./otomatik-oyuncu";
import { yerelSunucuBaslat, type YerelSunucu } from "./yerel-sunucu";

let icerik: ReturnType<typeof icerikYukle>;
let sunucu: YerelSunucu | undefined;
const istemciler: OtomatikOyuncu[] = [];

beforeAll(() => {
  icerik = icerikYukle();
});

afterEach(async () => {
  for (const i of istemciler.splice(0)) i.kapat();
  await sunucu?.kapat();
  sunucu = undefined;
});

const SURELER = { tanismaMs: 400, anonsMs: 30, hamleMs: 400, pazarlikEkMs: 0, acilisMs: 40, kursuMs: 300, kararMs: 20, siraMs: 400, hakemMs: 300, mirildanMs: 300, sarkiAcilisMs: 40, botGecikmeMs: 10 };

describe("telefondaki yerel sunucu protokolü", () => {
  it("oda sahibi bellekten, diğerleri WebSocket'ten bağlanıp oyunu bitirir", async () => {
    sunucu = await yerelSunucuBaslat(icerik, SURELER);
    const host = new OtomatikOyuncu(sunucu.url, "Ayşe", { ozelTasima: sunucu.bellekTasima() });
    istemciler.push(host);
    const kod = await host.olustur();
    for (const [ad, pasif] of [["Burak", false], ["Cem", false], ["Deniz", true]] as const) {
      const o = new OtomatikOyuncu(sunucu.url, ad, { tasima: "yerel", pasif });
      istemciler.push(o);
      expect((await o.katil(kod)).tamam).toBe(true);
    }
    host.gonder("oda:ayar", { elSayisi: 3 });
    await host.bekle((g) => g.oyuncular.length === 4 && g.ayarlar.elSayisi === 3);
    expect((await host.istek("oyun:baslat")).tamam).toBe(true);
    const sonlar = await Promise.all(istemciler.map((o) => o.bekle((g) => g.faz === "final")));
    const final = sonlar[0]!.final!;
    expect(final.siralama).toHaveLength(4);
    for (const s of sonlar) expect(s.final!.siralama).toEqual(final.siralama);
  });

  it("bağlantısı kopan tarayıcı aynı kimlikle kendiliğinden geri döner", async () => {
    sunucu = await yerelSunucuBaslat(icerik, SURELER);
    const host = new OtomatikOyuncu(sunucu.url, "Ayşe", { ozelTasima: sunucu.bellekTasima() });
    istemciler.push(host);
    const kod = await host.olustur();
    const burak = new OtomatikOyuncu(sunucu.url, "Burak", { tasima: "yerel" });
    istemciler.push(burak);
    await burak.katil(kod);
    burak.kapat();
    await host.bekle((g) => g.oyuncular.some((o) => o.ad === "Burak" && !o.bagli));
    const yeni = new OtomatikOyuncu(sunucu.url, "Burak", { tasima: "yerel", oyuncuId: burak.oyuncuId });
    istemciler.push(yeni);
    expect((await yeni.katil(kod)).tamam).toBe(true);
    const g = await host.bekle((g) => g.oyuncular.some((o) => o.ad === "Burak" && o.bagli));
    expect(g.oyuncular).toHaveLength(2);
  });

  it("yanıt bekleyen istek bağlantı yokken hata döner", async () => {
    sunucu = await yerelSunucuBaslat(icerik, SURELER);
    const o = new OtomatikOyuncu(sunucu.url, "Ayşe", { tasima: "yerel" });
    istemciler.push(o);
    const y = await o.istek("oyun:baslat");
    expect(y.tamam).toBe(false);
  });
});

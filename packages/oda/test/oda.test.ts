import { icerikYukle } from "@yol/motor/node";
import { afterEach, describe, expect, it } from "vitest";
import { KOD_ALFABESI, kufurluMu, metinKoprusu, odaKoduUret, OdaYoneticisi, rastgeleKimlik } from "../src";

const icerik = icerikYukle();
const yoneticiler: OdaYoneticisi[] = [];
function yeniYonetici() {
  const y = new OdaYoneticisi(icerik, { tanismaMs: 1_000, secimMs: 1_000, botGecikmeMs: 10 });
  yoneticiler.push(y);
  return y;
}
afterEach(() => {
  for (const y of yoneticiler.splice(0)) y.kapat();
});

const bekle = () => new Promise((c) => setTimeout(c, 0));

describe("kimlik ve kod", () => {
  it("kimlik onaltılık ve tekil", () => {
    const a = rastgeleKimlik();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(rastgeleKimlik()).not.toBe(a);
  });

  it("oda kodu 4 harf, alfabeden ve var olanlarla çakışmaz", () => {
    const kullanilan = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const kod = odaKoduUret((k) => kullanilan.has(k));
      expect(kod).toHaveLength(4);
      for (const h of kod) expect(KOD_ALFABESI).toContain(h);
      expect(kullanilan.has(kod)).toBe(false);
      kullanilan.add(kod);
    }
  });

  it("kaba adları reddeder", () => {
    expect(kufurluMu("salak")).toBe(true);
    expect(kufurluMu("Ayşe")).toBe(false);
  });
});

describe("metin köprüsü (telefondaki sunucunun WebSocket mesajları)", () => {
  it("yanıtı aynı ack numarasıyla, durumu olay olarak gönderir", async () => {
    const giden: unknown[] = [];
    const kopru = metinKoprusu(yeniYonetici(), (m) => giden.push(JSON.parse(m)));
    kopru.mesaj(JSON.stringify({ ad: "oda:olustur", veri: { ad: "Ayşe", oyuncuId: "a".repeat(32) }, ack: 7 }));
    await bekle();
    const yanit = giden.find((m) => (m as { ack?: number }).ack === 7) as { veri: { tamam: boolean; kod?: string } };
    expect(yanit.veri.tamam).toBe(true);
    expect(yanit.veri.kod).toHaveLength(4);
    expect(giden.some((m) => (m as { ad?: string }).ad === "durum")).toBe(true);
  });

  it("bozuk ya da tanımsız mesajlar sunucuyu düşürmez", async () => {
    const giden: string[] = [];
    const kopru = metinKoprusu(yeniYonetici(), (m) => giden.push(m));
    kopru.mesaj("{bozuk");
    kopru.mesaj(JSON.stringify({ veri: 1 }));
    kopru.mesaj(JSON.stringify({ ad: "olmayan:olay", ack: 1 }));
    kopru.mesaj(JSON.stringify({ ad: "oda:katil", veri: { kod: 5 }, ack: 2 }));
    await bekle();
    const yanitlar = giden.map((m) => JSON.parse(m) as { ack?: number; veri?: { tamam: boolean } });
    expect(yanitlar.find((y) => y.ack === 2)?.veri?.tamam).toBe(false);
    kopru.kapandi();
  });

  it("bağlantı kopunca oyuncu bağlantısız görünür", async () => {
    const yonetici = yeniYonetici();
    const hostMesajlari: Array<{ ad?: string; veri?: { oyuncular?: Array<{ ad: string; bagli: boolean }> } }> = [];
    const host = metinKoprusu(yonetici, (m) => hostMesajlari.push(JSON.parse(m)));
    host.mesaj(JSON.stringify({ ad: "oda:olustur", veri: { ad: "Ayşe", oyuncuId: "a".repeat(32) }, ack: 1 }));
    await bekle();
    const kod = (hostMesajlari.find((m) => "ack" in m) as unknown as { veri: { kod: string } }).veri.kod;
    const misafir = metinKoprusu(yonetici, () => {});
    misafir.mesaj(JSON.stringify({ ad: "oda:katil", veri: { kod, ad: "Burak", oyuncuId: "b".repeat(32) }, ack: 1 }));
    await bekle();
    misafir.kapandi();
    await bekle();
    const son = hostMesajlari.filter((m) => m.ad === "durum").at(-1);
    expect(son?.veri?.oyuncular?.find((o) => o.ad === "Burak")?.bagli).toBe(false);
  });
});

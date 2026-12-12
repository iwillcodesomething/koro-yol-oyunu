import { icerikYukle } from "@yol/motor/node";
import { afterEach, describe, expect, it } from "vitest";
import type { OdaGorunumu } from "@yol/protokol";
import { cevapTemizle, KOD_ALFABESI, kufurluMu, metinKoprusu, odaKoduUret, OdaYoneticisi, rastgeleKimlik } from "../src";

const icerik = icerikYukle();
const yoneticiler: OdaYoneticisi[] = [];
function yeniYonetici() {
  const y = new OdaYoneticisi(icerik, { kadroMs: 20, yazMs: 200, oylaMs: 200, sonucMs: 20, botGecikmeMs: 5 });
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

/** Bir oyuncuyu taklit eden istemci: son durumu tutar, olay gönderir. */
function istemci(yonetici: OdaYoneticisi) {
  let son: OdaGorunumu | undefined;
  const bildirimler: string[] = [];
  const yanitlar = new Map<number, { tamam: boolean; kod?: string; hata?: string }>();
  let sayac = 0;
  const kopru = metinKoprusu(yonetici, (m) => {
    const x = JSON.parse(m) as { ad?: string; ack?: number; veri: never };
    if (x.ad === "durum") son = x.veri;
    else if (x.ad === "bildirim") bildirimler.push((x.veri as { metin: string }).metin);
    else if (typeof x.ack === "number") yanitlar.set(x.ack, x.veri);
  });
  return {
    get durum() {
      return son as OdaGorunumu;
    },
    bildirimler,
    gonder(ad: string, veri?: unknown) {
      const ack = ++sayac;
      kopru.mesaj(JSON.stringify({ ad, veri, ack }));
      return yanitlar.get(ack);
    },
  };
}

const bekleMs = (ms: number) => new Promise((c) => setTimeout(c, ms));
async function fazBekle(i: { durum: OdaGorunumu }, faz: string, enCokMs = 3000) {
  const bitis = Date.now() + enCokMs;
  while (i.durum?.faz !== faz) {
    if (Date.now() > bitis) throw new Error(`faz ${faz} gelmedi, şu an ${i.durum?.faz}`);
    await bekleMs(2);
  }
}

describe("parti oyunu akışı", () => {
  it("cevap temizliği: boş ve ağır küfür reddedilir, hafif şaka geçer", () => {
    expect(() => cevapTemizle("   ")).toThrow();
    expect(() => cevapTemizle("siktir")).toThrow();
    expect(cevapTemizle("  salak   bir  fikir ")).toBe("salak bir fikir");
    expect(cevapTemizle("x".repeat(80))).toHaveLength(48);
  });

  it("3 insan + 2 bot ile oyun baştan sona oynanır, oylama sırasında yazarlar gizli", async () => {
    const y = yeniYonetici();
    const ayse = istemci(y);
    ayse.gonder("oda:olustur", { ad: "Ayşe", oyuncuId: "a".repeat(32) });
    const kod = ayse.durum.kod;
    const burak = istemci(y);
    const cem = istemci(y);
    expect(burak.gonder("oda:katil", { kod, ad: "Burak", oyuncuId: "b".repeat(32) })?.tamam).toBe(true);
    cem.gonder("oda:katil", { kod, ad: "Cem", oyuncuId: "c".repeat(32) });
    ayse.gonder("oda:botEkle");
    ayse.gonder("oda:botEkle");
    ayse.gonder("oda:ayar", { turSayisi: 4 });
    expect(burak.gonder("oyun:baslat")?.tamam).toBe(false);
    expect(ayse.gonder("oyun:baslat")?.tamam).toBe(true);
    expect(ayse.durum.faz).toBe("kadro");
    expect(ayse.durum.oyuncular.every((o) => o.unvan && o.emoji)).toBe(true);
    const insanlar = [ayse, burak, cem];
    const gorulenTurler = new Set<string>();
    for (let tur = 1; tur <= 4; tur++) {
      await bekleMs(1);
      const bitis = Date.now() + 3000;
      while (!["yaz", "oyla"].includes(ayse.durum.faz) || ayse.durum.tur?.no !== tur) {
        if (Date.now() > bitis) throw new Error(`tur ${tur} başlamadı (${ayse.durum.faz})`);
        await bekleMs(2);
      }
      gorulenTurler.add(ayse.durum.tur!.tur);
      if (ayse.durum.faz === "yaz") {
        for (const [i, k] of insanlar.entries()) expect(k.gonder("oyun:cevap", { metin: `cevap ${tur}-${i}` })?.tamam).toBe(true);
        await fazBekle(ayse, "oyla");
      }
      for (const k of insanlar) {
        const t = k.durum.tur!;
        if (t.oyVeremem) continue;
        const secenekler = t.secenekler ?? [];
        // Kendi cevabı ya da kendisi seçenekler arasında yok.
        expect(secenekler.some((s) => s.id === k.durum.ben.id || s.metin === t.benimCevabim)).toBe(false);
        if (secenekler[0]) k.gonder("oyun:oy", { secim: secenekler[0].id });
      }
      // Oylama sürerken kimse başkasının yazarını göremez.
      expect(JSON.stringify(burak.durum)).not.toContain("yazanId");
      await fazBekle(ayse, tur === 4 ? "final" : "sonuc");
      if (tur < 4) {
        expect(ayse.durum.tur?.sonuc).toBeDefined();
      }
    }
    expect(gorulenTurler).toEqual(new Set(["doldur", "kimYapar", "kimYazdi"]));
    const final = ayse.durum.final!;
    expect(final.siralama).toHaveLength(5);
    expect(final.destan.length).toBeGreaterThanOrEqual(3);
    expect(final.oduller.length).toBeGreaterThan(0);
    expect(final.destan.join(" ")).not.toMatch(/\{ad\}|\{cevap\}|___/);
    ayse.gonder("oyun:lobiyeDon");
    expect(ayse.durum.faz).toBe("lobi");
    expect(ayse.durum.oyuncular.every((o) => o.puan === 0)).toBe(true);
  });

  it("oda sahibi fazları geçebilir, başkası geçemez", async () => {
    const y = yeniYonetici();
    const a = istemci(y);
    a.gonder("oda:olustur", { ad: "Ayşe", oyuncuId: "a".repeat(32) });
    const b = istemci(y);
    b.gonder("oda:katil", { kod: a.durum.kod, ad: "Burak", oyuncuId: "b".repeat(32) });
    a.gonder("oda:botEkle");
    a.gonder("oyun:baslat");
    b.gonder("oyun:gec");
    expect(a.durum.faz).toBe("kadro");
    a.gonder("oyun:gec");
    expect(["yaz", "oyla"]).toContain(a.durum.faz);
  });

  it("oyun sürerken yeni oyuncu giremez, eski oyuncu geri bağlanır", async () => {
    const y = yeniYonetici();
    const a = istemci(y);
    a.gonder("oda:olustur", { ad: "Ayşe", oyuncuId: "a".repeat(32) });
    a.gonder("oda:botEkle");
    a.gonder("oda:botEkle");
    a.gonder("oyun:baslat");
    const yabanci = istemci(y);
    expect(yabanci.gonder("oda:katil", { kod: a.durum.kod, ad: "Zeki", oyuncuId: "z".repeat(32) })?.tamam).toBe(false);
    const a2 = istemci(y);
    expect(a2.gonder("oda:katil", { kod: a.durum.kod, ad: "Ayşe", oyuncuId: "a".repeat(32) })?.tamam).toBe(true);
    expect(a2.durum.faz).toBe("kadro");
  });
});

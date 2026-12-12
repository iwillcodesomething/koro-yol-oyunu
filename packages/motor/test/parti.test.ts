import { describe, expect, it } from "vitest";
import {
  adlariBirlestir,
  BOSLUK,
  doldurSonucu,
  icerikDenetle,
  kimYaparSonucu,
  kimYazdiSonucu,
  odulleriHesapla,
  oylamaSecenekleri,
  planKur,
  PUAN,
  turSirasi,
} from "../src";
import { hamIcerikOku, icerikDizininiBul, icerikYukle } from "../src/node/yukleyici";

const icerik = icerikYukle();
const oyuncular = ["a", "b", "c", "d", "e"];

describe("içerik", () => {
  it("geçerli ve hedef sayılarda", () => {
    const d = icerikDenetle(hamIcerikOku(icerikDizininiBul()));
    expect(d.hatalar).toEqual([]);
    expect(icerik.doldur.length).toBeGreaterThanOrEqual(100);
    expect(icerik.kimYapar.length).toBeGreaterThanOrEqual(80);
    expect(icerik.kimYazdi.length).toBeGreaterThanOrEqual(50);
  });

  it("her doldur sorusunda tek boşluk var", () => {
    for (const s of icerik.doldur) expect(s.soru.split(BOSLUK)).toHaveLength(2);
  });

  it("kalıplarda ada ek gelmez (her adla doğru okunsun)", () => {
    for (const s of icerik.kimYapar) expect(s.destan).not.toMatch(/\{ad\}'/);
    for (const s of icerik.itiraflar) expect(s).not.toMatch(/\{ad\}'/);
  });

  it("bozuk içeriği yakalar", () => {
    const d = icerikDenetle({ doldur: [{ id: "x", soru: "boşluk yok" }] });
    expect(d.icerik).toBeUndefined();
    expect(d.hatalar.length).toBeGreaterThan(0);
  });
});

describe("plan", () => {
  it("aynı tohum aynı planı verir", () => {
    expect(planKur(icerik, oyuncular, 7, "t1")).toEqual(planKur(icerik, oyuncular, 7, "t1"));
  });

  it("tur sırası doldur ile biter, son tur iki kat", () => {
    for (let n = 4; n <= 12; n++) {
      const sira = turSirasi(n);
      expect(sira).toHaveLength(n);
      expect(sira[n - 1]).toBe("doldur");
      expect(new Set(sira).size).toBe(3);
    }
    const p = planKur(icerik, oyuncular, 7, "t2");
    expect(p.turlar.filter((t) => t.ikiKat)).toHaveLength(1);
    expect(p.turlar.at(-1)?.ikiKat).toBe(true);
  });

  it("bir oyunda soru tekrar etmez, kullanılanlar önce atlanır", () => {
    const p = planKur(icerik, oyuncular, 12, "t3");
    const idler = p.turlar.map((t) => t.soruId);
    expect(new Set(idler).size).toBe(idler.length);
    const p2 = planKur(icerik, oyuncular, 12, "t4", new Set(idler));
    for (const t of p2.turlar) expect(idler).not.toContain(t.soruId);
  });

  it("herkese unvan ve emoji, 40 kişide de", () => {
    const kirk = Array.from({ length: 40 }, (_, i) => `o${i}`);
    const p = planKur(icerik, kirk, 7, "t5");
    expect(new Set(Object.values(p.unvanlar)).size).toBe(40);
    expect(Object.keys(p.emojiler)).toHaveLength(40);
  });

  it("art arda 100 oyunda soru seti tekrar etmez", () => {
    const setler = new Set<string>();
    for (let i = 0; i < 100; i++) {
      setler.add(planKur(icerik, oyuncular, 7, `oyun-${i}`).turlar.map((t) => t.soruId).join(","));
    }
    expect(setler.size).toBe(100);
  });
});

describe("oylama seçenekleri", () => {
  const cevaplar = Array.from({ length: 30 }, (_, i) => ({ id: `c${i}`, yazanId: `o${i}`, metin: `m${i}` }));

  it("kendi cevabını göstermez, en fazla 8", () => {
    for (let i = 0; i < 30; i++) {
      const s = oylamaSecenekleri(cevaplar, `o${i}`, 8, "t");
      expect(s.length).toBe(8);
      expect(s.some((c) => c.yazanId === `o${i}`)).toBe(false);
    }
  });

  it("her cevap yaklaşık eşit gösterilir", () => {
    const sayim = new Map<string, number>();
    for (let i = 0; i < 30; i++) for (const c of oylamaSecenekleri(cevaplar, `o${i}`, 8, "t")) sayim.set(c.id, (sayim.get(c.id) ?? 0) + 1);
    expect(Math.min(...sayim.values())).toBeGreaterThanOrEqual(7);
    expect(Math.max(...sayim.values())).toBeLessThanOrEqual(9);
  });
});

describe("puanlar", () => {
  it("doldur: oy başına puan, birinciye ek, kendine oy sayılmaz", () => {
    const c = [
      { id: "1", yazanId: "a", metin: "x" },
      { id: "2", yazanId: "b", metin: "y" },
    ];
    const { sonuc, puanlar } = doldurSonucu(c, { a: "1", b: "1", c: "1", d: "2" }, false);
    expect(puanlar.a).toBe(2 * PUAN.oy + PUAN.durakBirincisi);
    expect(puanlar.b).toBe(PUAN.oy);
    expect(sonuc.tur === "doldur" && sonuc.kazananIdler).toEqual(["a"]);
  });

  it("son tur iki kat", () => {
    const c = [{ id: "1", yazanId: "a", metin: "x" }];
    expect(doldurSonucu(c, { b: "1" }, true).puanlar.a).toBe(2 * (PUAN.oy + PUAN.durakBirincisi));
  });

  it("kim yapar: çoğunluğu bilenler puan alır, eşitlikte iki kazanan", () => {
    const { sonuc, puanlar } = kimYaparSonucu({ a: "c", b: "c", c: "d", d: "a", e: "a" }, "Rozet", false);
    expect(sonuc.tur === "kimYapar" && sonuc.kazananIdler.sort()).toEqual(["a", "c"]);
    expect(puanlar.a).toBe(PUAN.kalabalik);
    expect(puanlar.c).toBeUndefined();
  });

  it("kim yazdı: doğru tahmin ve kandırma puanı", () => {
    const { sonuc, puanlar } = kimYazdiSonucu("a", "cevap", { b: "a", c: "d", d: "c", a: "b" }, [], false);
    expect(puanlar.b).toBe(PUAN.dogruTahmin);
    expect(puanlar.a).toBe(2 * PUAN.kandirma);
    expect(sonuc.tur === "kimYazdi" && sonuc.kandirilan).toBe(2);
  });

  it("ödüller sıfır olan başlıkları atlar", () => {
    const o = odulleriHesapla([
      { id: "a", puan: 300, oy: 2, rozet: 0, kandirma: 0, dogruTahmin: 1 },
      { id: "b", puan: 100, oy: 0, rozet: 2, kandirma: 0, dogruTahmin: 0 },
    ]);
    expect(o.map((x) => x.baslik)).toEqual(["Yolun Yıldızı", "Kalemşor", "Herkesin Şüphelisi", "Müneccim"]);
    expect(o.find((x) => x.baslik === "Herkesin Şüphelisi")?.oyuncuId).toBe("b");
  });

  it("adlar Türkçe birleşir", () => {
    expect(adlariBirlestir(["Ayşe"])).toBe("Ayşe");
    expect(adlariBirlestir(["Ayşe", "Can"])).toBe("Ayşe ve Can");
    expect(adlariBirlestir(["Ayşe", "Can", "Ece"])).toBe("Ayşe, Can ve Ece");
  });
});

describe("destan satırları", () => {
  it("tırnaklı boşluğa ikinci tırnak koymaz", async () => {
    const { doldurDestani } = await import("../src");
    expect(doldurDestani('Biri "___" dedi.', "eyvah", "Can")).toBe('Biri "eyvah" dedi. (Can)');
    expect(doldurDestani("Etiket: #___", "yol", "Can")).toBe("Etiket: #yol (Can)");
    expect(doldurDestani("Maskot: ___", "kedi", "Can")).toBe("Maskot: “kedi” (Can)");
  });
});

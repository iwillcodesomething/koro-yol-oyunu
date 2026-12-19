import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";

describe("Rng", () => {
  it("aynı tohum aynı diziyi üretir", () => {
    const a = Rng.tohumdan("koro");
    const b = Rng.tohumdan("koro");
    expect(Array.from({ length: 20 }, () => a.sayi())).toEqual(Array.from({ length: 20 }, () => b.sayi()));
  });

  it("farklı tohumlar farklı dizi üretir", () => {
    expect(Rng.tohumdan("a").sayi()).not.toBe(Rng.tohumdan("b").sayi());
  });

  it("çatallar birbirinden ve sıradan bağımsızdır", () => {
    const k = Rng.tohumdan("kok");
    k.sayi();
    k.sayi();
    expect(k.catal("x").sayi()).toBe(Rng.tohumdan("kok").catal("x").sayi());
    expect(k.catal("x").sayi()).not.toBe(k.catal("y").sayi());
  });

  it("tamsayi aralık içinde ve yaklaşık eşit dağılır", () => {
    const r = Rng.tohumdan("dagilim");
    const sayac = [0, 0, 0, 0, 0];
    for (let i = 0; i < 50_000; i++) sayac[r.tamsayi(5)]!++;
    for (const s of sayac) expect(s).toBeGreaterThan(9_000);
  });

  it("karistir elemanları korur, ornekle tekrarsızdır", () => {
    const r = Rng.tohumdan("k");
    const dizi = [1, 2, 3, 4, 5, 6, 7];
    expect([...r.karistir(dizi)].sort()).toEqual(dizi);
    const o = r.ornekle(dizi, 4);
    expect(new Set(o).size).toBe(4);
  });

  it("agirlikliSec ağırlığa saygı duyar", () => {
    const r = Rng.tohumdan("agirlik");
    let a = 0;
    for (let i = 0; i < 10_000; i++) if (r.agirlikliSec(["a", "b"], (x) => (x === "a" ? 3 : 1)) === "a") a++;
    expect(a / 10_000).toBeGreaterThan(0.7);
    expect(a / 10_000).toBeLessThan(0.8);
  });
});

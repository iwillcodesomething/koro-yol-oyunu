import { describe, expect, it } from "vitest";
import { genislet, simgeleriBul } from "../src/gramer";
import { Rng } from "../src/rng";

const ad = (metin: string) => ({ metin, ozelAd: true });

describe("gramer motoru", () => {
  it("değişkenleri ve ekleri uygular", () => {
    const metin = genislet("{yapan}, {hedef.e} #nesne# verdi.", {
      havuzlar: { nesne: ["termos"] },
      degiskenler: { yapan: ad("Burak"), hedef: ad("Ayşe") },
      rng: Rng.tohumdan("t"),
    });
    expect(metin).toBe("Burak, Ayşe'ye termos verdi.");
  });

  it("iç içe havuzları genişletir ve cümleyi büyük harfle başlatır", () => {
    const metin = genislet("#a#", {
      havuzlar: { a: ["#b# geldi"], b: ["ilker"] },
      degiskenler: {},
      rng: Rng.tohumdan("t"),
    });
    expect(metin).toBe("İlker geldi");
  });

  it("aynı genişletmede aynı havuzdan farklı öğe seçmeye çalışır", () => {
    for (let i = 0; i < 50; i++) {
      const metin = genislet("#x# ve #x#", { havuzlar: { x: ["elma", "armut"] }, degiskenler: {}, rng: Rng.tohumdan(`s${i}`) });
      expect(["Elma ve armut", "Armut ve elma"]).toContain(metin);
    }
  });

  it("aynı tohum aynı metni verir", () => {
    const b = () => ({ havuzlar: { x: ["a", "b", "c", "d"] }, degiskenler: {}, rng: Rng.tohumdan("sabit") });
    expect(genislet("#x# #x# #x#", b())).toBe(genislet("#x# #x# #x#", b()));
  });

  it("bilinmeyen havuz ya da değişkende hata verir", () => {
    const b = { havuzlar: {}, degiskenler: {}, rng: Rng.tohumdan("t") };
    expect(() => genislet("#yok#", b)).toThrow(/havuz/);
    expect(() => genislet("{yok}", b)).toThrow(/değişken/);
  });

  it("döngüsel havuzu yakalar", () => {
    expect(() => genislet("#a#", { havuzlar: { a: ["#a#"] }, degiskenler: {}, rng: Rng.tohumdan("t") })).toThrow(/derin/);
  });

  it("simgeleriBul ekleri ayırır", () => {
    expect(simgeleriBul("{hedef.in.buyuk} #yer#")).toEqual({
      havuzlar: [{ ad: "yer", ekler: [] }],
      degiskenler: [{ ad: "hedef", ekler: ["in", "buyuk"] }],
    });
  });
});

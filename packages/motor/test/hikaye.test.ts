import { describe, expect, it } from "vitest";
import {
  bolumuCoz,
  doldur,
  eslestir,
  hedefDagit,
  hedefTuttuMu,
  karakterDagit,
  olaylariSirala,
  sahneSec,
  sanikSec,
  tersKoseleriSec,
  type HamleKaydi,
  type OyunKaydi,
} from "../src/hikaye";
import { icerikYukle } from "../src/node/yukleyici";
import { Rng } from "../src/rng";

const icerik = icerikYukle();
const h = (a: string, b: string, hamle: HamleKaydi["hamle"]): HamleKaydi => ({ a, b, hamle });
const tur = (hs: HamleKaydi[]) => bolumuCoz(hs).map((o) => o.tur).sort();

describe("şablon", () => {
  it("adlara ek getirir", () => {
    expect(doldur("{a} son tostu {b:e} verdi, {b:in} günü güzel geçti.", { a: "Ayşe", b: "Can" })).toBe(
      "Ayşe son tostu Can'a verdi, Can'ın günü güzel geçti.",
    );
    expect(doldur("{x:i} gördüm", { x: "Selin 2" })).toBe("Selin 2'yi gördüm");
  });
});

describe("bölüm çözümü", () => {
  it("karşılıklı ortaklık ittifak, iyiliğe kazık ihanet", () => {
    expect(tur([h("a", "b", "ortak"), h("b", "a", "ortak")])).toEqual(["ittifak"]);
    expect(tur([h("a", "b", "iyilik"), h("b", "a", "ortak")])).toEqual(["dostluk"]);
    expect(tur([h("a", "b", "kazik"), h("b", "a", "kazik")])).toEqual(["karsilikliKazik"]);
    const ihanet = bolumuCoz([h("a", "b", "ortak"), h("b", "a", "kazik")]);
    expect(ihanet).toHaveLength(1);
    expect(ihanet[0]).toMatchObject({ tur: "ihanet", a: "b", b: "a", puanlar: { b: 50, a: -20 } });
  });

  it("kazık yiyeni başkası iyilikle kurtarır", () => {
    const o = bolumuCoz([h("a", "b", "kazik"), h("c", "b", "iyilik")]);
    expect(o.map((x) => x.tur).sort()).toEqual(["iyilik", "kurtarildi"]);
    const k = o.find((x) => x.tur === "kurtarildi")!;
    expect(k).toMatchObject({ a: "a", b: "b", c: "c" });
    expect(k.puanlar.a).toBeLessThan(0);
    expect(k.puanlar.c).toBeGreaterThan(0);
  });

  it("ters köşeler puanı katlar", () => {
    const hs = [h("a", "b", "kazik")];
    expect(bolumuCoz(hs)[0]!.puanlar.a).toBe(30);
    expect(bolumuCoz(hs, { id: "cifteKazik" })[0]!.puanlar.a).toBe(60);
    expect(bolumuCoz(hs, { id: "bayram" })[0]!.puanlar.a).toBe(30);
    expect(bolumuCoz(hs, { id: "yildiz", yildiz: "b" })[0]!.puanlar.b).toBe(-40);
    expect(bolumuCoz(hs, { id: "intikam", intikamcilar: new Set(["a"]) })[0]!.puanlar.a).toBe(60);
    expect(bolumuCoz(hs, { id: "final" }, 2)[0]!.puanlar.a).toBe(60);
  });

  it("kendine hamle sayılmaz, her yönlü hamle tek olaya girer", () => {
    const o = bolumuCoz([h("a", "a", "kazik"), h("a", "b", "iyilik"), h("b", "c", "kazik"), h("c", "a", "ortak")]);
    expect(o).toHaveLength(3);
  });

  it("öne çıkanlar: ihanet en önde, kürsüye hain çıkar", () => {
    const o = bolumuCoz([h("a", "b", "iyilik"), h("c", "d", "ortak"), h("d", "c", "kazik"), h("e", "a", "kazik")]);
    expect(olaylariSirala(o)[0]!.tur).toBe("ihanet");
    expect(sanikSec(Rng.tohumdan("k"), o)).toEqual({ sanik: "d", b: "c" });
    expect(sanikSec(Rng.tohumdan("k"), bolumuCoz([h("a", "b", "iyilik")]))).toBeUndefined();
  });
});

describe("dağıtım", () => {
  const kisiler = Array.from({ length: 12 }, (_, i) => `o${i}`);

  it("eşleştirmede kimse kendine düşmez, herkes bir kez hedef olur", () => {
    for (let t = 0; t < 50; t++) {
      const m = eslestir(Rng.tohumdan(`e${t}`), kisiler);
      expect([...m.entries()].every(([a, b]) => a !== b)).toBe(true);
      expect(new Set(m.values()).size).toBe(kisiler.length);
    }
  });

  it("herkese farklı unvan ve bir görev", () => {
    const k = karakterDagit(Rng.tohumdan("r"), kisiler, icerik.roller);
    expect(new Set([...k.values()].map((x) => x.rol)).size).toBe(kisiler.length);
    const g = hedefDagit(Rng.tohumdan("g"), kisiler, 4);
    expect(g.size).toBe(kisiler.length);
    for (const [id, hd] of g) expect(hd.x).not.toBe(id);
  });

  it("sahneler: tekrarsız, art arda aynı yer yok", () => {
    for (let t = 0; t < 200; t++) {
      const s = sahneSec(Rng.tohumdan(`s${t}`), icerik.sahneler, 6, new Set());
      expect(new Set(s).size).toBe(6);
      for (let i = 1; i < s.length; i++) expect(icerik.sahneler[s[i]!]!.resim).not.toBe(icerik.sahneler[s[i - 1]!]!.resim);
    }
  });

  it("ters köşeler: pazarlıkla başlar, finalle biter, ortada tekrar yok", () => {
    const t = tersKoseleriSec(Rng.tohumdan("t"), 6);
    expect(t[0]).toBe("pazarlik");
    expect(t.at(-1)).toBe("final");
    expect(new Set(t).size).toBe(6);
  });
});

describe("görevler", () => {
  const kayit = (hamleler: HamleKaydi[][], kursuler: OyunKaydi["kursuler"] = []): OyunKaydi => ({
    hamleler,
    olaylar: hamleler.map((b) => bolumuCoz(b)),
    kursuler,
  });

  it("görevler tutar ya da tutmaz", () => {
    const k = kayit([[h("a", "b", "iyilik"), h("b", "a", "iyilik"), h("c", "a", "kazik")], [h("a", "b", "ortak"), h("d", "c", "iyilik")]]);
    expect(hedefTuttuMu("a", { tur: "iyilikIki", x: "b" }, k)).toBe(true);
    expect(hedefTuttuMu("a", { tur: "karsilikli", x: "b" }, k)).toBe(true);
    expect(hedefTuttuMu("a", { tur: "ittifak", x: "b" }, k)).toBe(false);
    // c'nin kazığını b'nin iyiliği boşa çıkardı: a temiz, c'nin kazığı tutmadı.
    expect(hedefTuttuMu("a", { tur: "temiz" }, k)).toBe(true);
    expect(hedefTuttuMu("c", { tur: "kazikAt", x: "a" }, k)).toBe(false);
    expect(hedefTuttuMu("c", { tur: "kazikAt", x: "a" }, kayit([[h("c", "a", "kazik")]]))).toBe(true);
    expect(hedefTuttuMu("a", { tur: "temiz" }, kayit([[h("c", "a", "kazik")]]))).toBe(false);
    expect(hedefTuttuMu("a", { tur: "kazikYe", x: "c" }, k)).toBe(true);
    expect(hedefTuttuMu("d", { tur: "ucKisi" }, k)).toBe(false);
    expect(hedefTuttuMu("c", { tur: "kursu" }, kayit([], [{ sanik: "c", inandi: true }]))).toBe(true);
    expect(hedefTuttuMu("b", { tur: "ihanet" }, kayit([[h("a", "b", "iyilik"), h("b", "a", "kazik")]]))).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import {
  doldur,
  durakPlani,
  hamleSecenekleri,
  herkesSonucu,
  HIKAYE_PUAN,
  kaptanSec,
  kimSonucu,
  siralaSonucu,
  soruSec,
  soruTurPlani,
} from "../src/hikaye";
import { odulleriHesapla, bosIstatistik } from "../src/oduller";
import { icerikYukle } from "../src/node/yukleyici";
import { Rng } from "../src/rng";

const icerik = icerikYukle();

describe("şablon", () => {
  it("adlara ek getirir, eşyaya dokunmaz", () => {
    expect(doldur("{x} son tostu {k:e} verdi, {k:in} günü güzel geçti.", { x: "Ayşe", k: "Can" })).toBe(
      "Ayşe son tostu Can'a verdi, Can'ın günü güzel geçti.",
    );
    expect(doldur("{x:i} gördüm", { x: "Selin 2" })).toBe("Selin 2'yi gördüm");
    expect(doldur("{x} çantasından {e} çıkardı.", { x: "Murat", e: "nota defteri" })).toBe("Murat çantasından nota defteri çıkardı.");
  });
});

describe("durak planı", () => {
  it("kalkışla başlar, varışla biter, yol sırası korunur, durak tekrarlanmaz", () => {
    for (let t = 0; t < 200; t++) {
      for (const adet of [4, 6, 8, 12]) {
        const plan = durakPlani(Rng.tohumdan(`p${t}/${adet}`), icerik.duraklar, adet);
        const d = plan.map((i) => icerik.duraklar[i]!);
        expect(plan).toHaveLength(adet);
        expect(new Set(plan).size).toBe(adet);
        expect(d[0]!.asama).toBe("kalkis");
        expect(d.at(-1)!.asama).toBe("varis");
        const yol = d.filter((x) => x.asama === "yol");
        expect(yol.length).toBe(adet - 1 - (adet >= 7 ? 2 : 1));
        for (let i = 1; i < yol.length; i++) expect(yol[i]!.saat).toBeGreaterThanOrEqual(yol[i - 1]!.saat);
      }
    }
  });

  it("kullanılmış duraklar sona kalır", () => {
    const ilk = durakPlani(Rng.tohumdan("a"), icerik.duraklar, 8);
    const kullanilan = new Set(ilk.map((i) => icerik.duraklar[i]!.id));
    const ikinci = durakPlani(Rng.tohumdan("b"), icerik.duraklar, 8, kullanilan);
    const yolIkinci = ikinci.filter((i) => icerik.duraklar[i]!.asama === "yol");
    expect(yolIkinci.some((i) => kullanilan.has(icerik.duraklar[i]!.id))).toBe(false);
  });
});

describe("soru türleri", () => {
  it("ilk soru herkese; herkes art arda gelmez; kalabalıkta sırala olur; küçükte olmaz", () => {
    for (let t = 0; t < 300; t++) {
      const tur = soruTurPlani(Rng.tohumdan(`t${t}`), 8, 6);
      expect(tur[0]).toBe("herkes");
      for (let i = 1; i < tur.length; i++) expect(tur[i] === "herkes" && tur[i - 1] === "herkes").toBe(false);
      expect(tur).toContain("sirala");
      expect(soruTurPlani(Rng.tohumdan(`k${t}`), 8, 3)).not.toContain("sirala");
    }
  });

  it("her durakta her türden soru var", () => {
    for (const d of icerik.duraklar) for (const t of ["kim", "sirala", "herkes"] as const) expect(soruSec(Rng.tohumdan(d.id), d, t).tur).toBe(t);
  });

  it("yıldıza iki farklı hamle gösterilir", () => {
    const d = icerik.duraklar[0]!;
    const s = hamleSecenekleri(Rng.tohumdan("h"), d);
    expect(s).toHaveLength(2);
    expect(s[0]).not.toBe(s[1]);
  });
});

describe("puanlar", () => {
  it("kim: bilen 100, kaptan bilen başına 50", () => {
    const r = kimSonucu("k", "b", new Map([["a", "b"], ["b", "b"], ["c", "a"]]));
    expect(r.yildiz).toBe("b");
    expect(r.dogrular.sort()).toEqual(["a", "b"]);
    expect(r.puanlar).toEqual({ a: HIKAYE_PUAN.dogru, b: HIKAYE_PUAN.dogru, k: 2 * HIKAYE_PUAN.kaptanBasina });
    expect(kimSonucu("k", "b", new Map([["a", "b"]]), 2).puanlar.a).toBe(200);
  });

  it("kaptan puanı tavanlı", () => {
    const t = new Map(Array.from({ length: 10 }, (_, i) => [`o${i}`, "x"] as const));
    expect(kimSonucu("k", "x", t).puanlar.k).toBe(HIKAYE_PUAN.kaptanEnCok);
  });

  it("sırala: birinci 100, ilk üç 40", () => {
    const r = siralaSonucu("k", ["a", "b", "c"], new Map([["a", "a"], ["b", "c"], ["c", "d"], ["d", "a"]]));
    expect(r.yildiz).toBe("a");
    expect(r.ikinci).toBe("b");
    expect(r.puanlar).toEqual({ a: 100, d: 100, b: 40, k: 100 });
  });

  it("herkes: en çok oy alan yıldız, kendine oy sayılmaz", () => {
    const r = herkesSonucu(Rng.tohumdan("h"), new Map([["a", "c"], ["b", "c"], ["c", "c"], ["d", "a"]]));
    expect(r.yildiz).toBe("c");
    expect(r.oylar?.[0]).toEqual({ id: "c", sayi: 2 });
    expect(r.puanlar).toEqual({ a: 100, b: 100 });
    expect(herkesSonucu(Rng.tohumdan("h"), new Map()).yildiz).toBeUndefined();
  });
});

describe("kaptan", () => {
  it("yıldız kaptan olur; ama kaptanlık bir kişide toplanmaz", () => {
    const uyeler = ["a", "b", "c", "d"];
    expect(kaptanSec(Rng.tohumdan("k"), uyeler, "b", new Map())).toBe("b");
    expect(kaptanSec(Rng.tohumdan("k"), uyeler, "b", new Map([["b", 2]]))).not.toBe("b");
    expect(kaptanSec(Rng.tohumdan("k"), uyeler, "b", new Map(), "b")).not.toBe("b");
  });
});

describe("ödüller", () => {
  it("ödüller farklı kişilere dağılır", () => {
    const a = { ...bosIstatistik("a"), yildiz: 3, dogru: 3 };
    const b = { ...bosIstatistik("b"), dogru: 3 };
    const o = odulleriHesapla("hikaye", [a, b]);
    expect(o.find((x) => x.baslik === "Herkesi tanıyan")?.oyuncuId).toBe("b");
  });
});

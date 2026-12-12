import { describe, expect, it } from "vitest";
import { hainEliKur, hainOylariniSay, hainPuanla, hainSayisi, HAIN_PUAN, masalariKur, OZEL_KATEGORI, TAHMIN_SECENEGI } from "../src/hain";
import { icerikYukle } from "../src/node/yukleyici";
import { Rng } from "../src/rng";

const icerik = icerikYukle();
const kisiler = (n: number, on = "o") => Array.from({ length: n }, (_, i) => `${on}${i}`);

describe("masalariKur", () => {
  it("3 kişiden küçük masa bırakmaz", () => {
    expect(masalariKur([kisiler(5, "a"), kisiler(2, "b")])).toEqual([[...kisiler(5, "a"), ...kisiler(2, "b")]]);
    expect(masalariKur([kisiler(4, "a"), kisiler(4, "b"), []])).toHaveLength(2);
    expect(masalariKur([kisiler(1, "a"), kisiler(1, "b"), kisiler(1, "c")]).map((m) => m.length)).toEqual([3]);
  });
  it("40 kişi 4 masaya bölünür", () => {
    const m = masalariKur([kisiler(10, "a"), kisiler(10, "b"), kisiler(10, "c"), kisiler(10, "d")]);
    expect(m.map((x) => x.length)).toEqual([10, 10, 10, 10]);
  });
});

describe("hainEliKur", () => {
  it("her masaya ayrı kelime ve kategori, doğru hain sayısı, 6 seçenek", () => {
    const masalar = [kisiler(4, "a"), kisiler(8, "b"), kisiler(12, "c")];
    const plan = hainEliKur(Rng.tohumdan("t"), masalar, icerik, [], new Set());
    expect(new Set(plan.map((p) => p.kelime)).size).toBe(3);
    expect(new Set(plan.map((p) => p.kategori)).size).toBe(3);
    plan.forEach((p, i) => {
      const masa = masalar[i]!;
      expect(p.hainler).toHaveLength(hainSayisi(masa.length));
      expect(p.hainler.every((h) => masa.includes(h))).toBe(true);
      expect([...p.sira].sort()).toEqual([...masa].sort());
      expect(p.secenekler).toHaveLength(TAHMIN_SECENEGI);
      expect(p.secenekler).toContain(p.kelime);
      expect(new Set(p.secenekler).size).toBe(TAHMIN_SECENEGI);
    });
  });

  it("grubun kelimesi çıkınca ekleyen hain olmaz", () => {
    const ozel = ["Şef Ahmet", "Arka koltuk", "Kayıp nota", "Prova odası", "Mola çorbası", "Kırık mikrofon"].map((kelime) => ({ kelime, ekleyen: "a0" }));
    let ozelCikti = 0;
    for (let i = 0; i < 200; i++) {
      const [p] = hainEliKur(Rng.tohumdan(`o${i}`), [kisiler(5, "a")], icerik, ozel, new Set());
      if (p!.kategori === OZEL_KATEGORI) {
        ozelCikti++;
        expect(p!.hainler).not.toContain("a0");
        expect(p!.secenekler.every((s) => ozel.some((o) => o.kelime === s))).toBe(true);
      }
    }
    expect(ozelCikti).toBeGreaterThan(30);
    expect(ozelCikti).toBeLessThan(120);
  });

  it("kullanılan kelimeleri tekrar seçmez (taze varken)", () => {
    const kullanilan = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const [p] = hainEliKur(Rng.tohumdan(`k${i}`), [kisiler(4)], icerik, [], kullanilan);
      expect(kullanilan.has(p!.kelime)).toBe(false);
      kullanilan.add(p!.kelime);
    }
  });
});

describe("oy sayımı ve puan", () => {
  const plan = { sira: ["a", "b", "c", "d", "e"], kelime: "Simit", kategori: "Yemek", secenekler: [], hainler: ["c"] };

  it("çoğunluk haini bulursa yakalanır; doğru oy verenler puan alır", () => {
    const oylar = { a: "c", b: "c", d: "a", e: "c", c: "a" };
    const sayim = hainOylariniSay(plan, oylar);
    expect(sayim.yakalananlar).toEqual(["c"]);
    expect(sayim.suclananlar).toEqual([]);
    const { puanlar, sonuc } = hainPuanla(0, plan, sayim, oylar, { c: "Simit" }, false);
    expect(puanlar).toEqual({ a: 100, b: 100, c: HAIN_PUAN.tahmin, d: 0, e: 100 });
    expect(sonuc.tahminler.c).toEqual({ secim: "Simit", dogru: true });
  });

  it("eşitlikte sınırdakilerin hepsi suçlanır; hain dahilse yakalanır", () => {
    const sayim = hainOylariniSay(plan, { a: "b", b: "c", c: "b", d: "c", e: "a" });
    expect(sayim.yakalananlar).toEqual(["c"]);
    expect(sayim.suclananlar).toEqual(["b"]);
  });

  it("oylar herkese dağılırsa masa karar veremez, hain kaçar", () => {
    const sayim = hainOylariniSay(plan, { a: "b", b: "c", c: "d", d: "e", e: "a" });
    expect(sayim.yakalananlar).toEqual([]);
    expect(sayim.suclananlar).toEqual([]);
  });

  it("hain kaçarsa 250, iki kat elde 500", () => {
    const oylar = { a: "b", b: "a", c: "a", d: "a", e: "b" };
    const sayim = hainOylariniSay(plan, oylar);
    expect(sayim.yakalananlar).toEqual([]);
    expect(hainPuanla(0, plan, sayim, oylar, {}, true).puanlar.c).toBe(500);
  });

  it("kimse oy vermezse kimse suçlanmaz; kendine verilen oy sayılmaz", () => {
    expect(hainOylariniSay(plan, {})).toMatchObject({ yakalananlar: [], suclananlar: [] });
    expect(hainOylariniSay(plan, { c: "c" }).oylar.c).toBe(0);
  });
});

describe("hain seçimi", () => {
  it("bu oyunda hain olmuş kişiyi, başka aday varken yeniden seçmez", () => {
    const masa = ["a", "b", "c", "d", "e"];
    for (let t = 0; t < 200; t++) {
      const [plan] = hainEliKur(Rng.tohumdan(`t${t}`), [masa], icerik, [], new Set(), new Set(["a", "b", "c"]));
      expect(["d", "e"]).toContain(plan!.hainler[0]);
    }
  });
});

import { describe, expect, it } from "vitest";
import {
  azGecenler,
  bayrakUygula,
  bolumu,
  doldur,
  grupSonucu,
  HIKAYE_PUAN,
  kahramanSonucu,
  kimSonucu,
  kosulTutar,
  olasilikSayisi,
  sahneSec,
  sayiOku,
  sonSec,
  turTercihi,
  type SecimTuru,
} from "../src/hikaye";
import { bosIstatistik, odulleriHesapla } from "../src/oduller";
import { icerikYukle } from "../src/node/yukleyici";
import { Rng } from "../src/rng";
import type { Sahne } from "../src/icerik";

const icerik = icerikYukle();
const dizi = icerik.dizi;

describe("şablon", () => {
  it("adlara ek getirir", () => {
    expect(doldur("{k} son tostu {r:e} verdi, {r:in} günü güzel geçti.", { k: "Ayşe", r: "Can" })).toBe(
      "Ayşe son tostu Can'a verdi, Can'ın günü güzel geçti.",
    );
    expect(doldur("{x:i} gördüm", { x: "Selin 2" })).toBe("Selin 2'yi gördüm");
    expect(doldur("{n} kişi", { n: "12" })).toBe("12 kişi");
  });
});

describe("dallanma", () => {
  it("koşullar bayraklara bakar", () => {
    const b = new Set(["a"]);
    expect(kosulTutar(undefined, b)).toBe(true);
    expect(kosulTutar({ var: ["a"] }, b)).toBe(true);
    expect(kosulTutar({ var: ["a", "c"] }, b)).toBe(false);
    expect(kosulTutar({ yok: ["a"] }, b)).toBe(false);
    bayrakUygula(b, ["c"], ["a"]);
    expect([...b]).toEqual(["c"]);
  });

  it("bölümler: ilk sahne açılış, son sahne doruk", () => {
    expect([0, 1, 2, 3].map((i) => bolumu(i, 4))).toEqual(["acilis", "yol", "yol", "doruk"]);
  });

  it("türler dönüşümlü gelir, en geç üç sahnede bir kim", () => {
    expect(turTercihi(["grup", "grup"])).toBe("kim");
    expect(turTercihi(["kahraman"])).toBe("grup");
    expect(turTercihi(["kim"])).toBe("kahraman");
  });

  it("bin oyunda sahne dizisi neredeyse hiç tekrarlamaz, koşullar her zaman tutar, açık bayraklara bağlı sahneler gelir", () => {
    const diziler = new Set<string>();
    let kosulluGeldi = 0;
    const turSayac: Record<string, number> = { grup: 0, kahraman: 0, kim: 0 };
    for (let oyun = 0; oyun < 1000; oyun++) {
      const rng = Rng.tohumdan(`oyun${oyun}`);
      const bayraklar = new Set<string>();
      const kullanilan = new Set<string>();
      const gecmis: SecimTuru[] = [];
      const ids: string[] = [];
      let sonraki: string | undefined;
      for (let i = 0; i < 8; i++) {
        const bolum = bolumu(i, 8);
        let s: Sahne | undefined;
        if (sonraki) {
          const d = dizi.sahneler.find((x) => x.id === sonraki)!;
          if (d.bolum === bolum) {
            s = d;
            sonraki = undefined;
          } else if (d.bolum === "yol") sonraki = undefined;
        }
        s ??= sahneSec(rng.catal(`s${i}`), dizi, { bolum, bayraklar, kullanilan, gecmis });
        if (!s.devam) expect(kosulTutar(s.kosul, bayraklar)).toBe(true);
        if (s.kosul?.var?.length || s.devam) kosulluGeldi++;
        expect(kullanilan.has(s.id)).toBe(false);
        kullanilan.add(s.id);
        ids.push(s.id);
        gecmis.push(s.secim.tur);
        turSayac[s.secim.tur]!++;
        if (s.secim.tur === "kim") bayrakUygula(bayraklar, s.secim.bayrak);
        else {
          const c = rng.catal(`c${i}`).sec(s.secim.secenekler);
          bayrakUygula(bayraklar, c.bayrak, c.sil);
          if (c.sonraki) sonraki = c.sonraki;
        }
      }
      diziler.add(ids.join(","));
      expect(sonSec(rng.catal("son"), dizi, bayraklar)).toBeDefined();
    }
    expect(diziler.size).toBeGreaterThanOrEqual(990);
    expect(kosulluGeldi).toBeGreaterThan(1500);
    expect(Math.min(...Object.values(turSayac))).toBeGreaterThan(1000);
  });

  it("son, açık bayraklara en çok uyanı seçer", () => {
    const bagli = dizi.sonlar.find((s) => s.kosul?.var?.length === 1)!;
    const b = new Set(bagli.kosul!.var);
    for (let i = 0; i < 20; i++) expect(sonSec(Rng.tohumdan(`s${i}`), dizi, b).kosul?.var?.length).toBeGreaterThan(0);
  });
});

describe("kararlar ve puanlar", () => {
  it("grup: çoğunluk kazanır, çoğunluğa puan", () => {
    const s = grupSonucu(Rng.tohumdan("g"), new Map([["a", 0], ["b", 1], ["c", 1]]), 2);
    expect(s.secilen).toBe(1);
    expect(s.dogrular.sort()).toEqual(["b", "c"]);
    expect(s.yanilanlar).toEqual(["a"]);
    expect(s.puanlar).toEqual({ b: HIKAYE_PUAN.cogunluk, c: HIKAYE_PUAN.cogunluk });
    expect(s.dagilim.map((d) => d.sayi)).toEqual([1, 2]);
  });

  it("grup: kimse oy vermezse de bir yol seçilir", () => {
    const s = grupSonucu(Rng.tohumdan("bos"), new Map(), 3);
    expect(s.secilen).toBeGreaterThanOrEqual(0);
    expect(s.secilen).toBeLessThan(3);
  });

  it("kahraman: bilenlere puan, kahramana bilemeyenler kadar", () => {
    const s = kahramanSonucu(Rng.tohumdan("k"), "k", 1, new Map([["a", 1], ["b", 0], ["c", 0]]), 2, 2);
    expect(s.secilen).toBe(1);
    expect(s.dogrular).toEqual(["a"]);
    expect(s.puanlar.a).toBe(HIKAYE_PUAN.dogru * 2);
    expect(s.puanlar.k).toBe(2 * HIKAYE_PUAN.kahramanBasina * 2);
  });

  it("kahraman seçmezse oyun seçer", () => {
    const s = kahramanSonucu(Rng.tohumdan("k2"), "k", undefined, new Map(), 3);
    expect(s.secilen).toBeGreaterThanOrEqual(0);
  });

  it("kim: en çok oy alan seçilir; seçilene ve ona oy verenlere puan", () => {
    const s = kimSonucu(Rng.tohumdan("x"), new Map([["a", "c"], ["b", "c"], ["c", "a"]]), ["a", "b", "c"]);
    expect(s.kisi).toBe("c");
    expect(s.puanlar).toEqual({ a: HIKAYE_PUAN.kimOy, b: HIKAYE_PUAN.kimOy, c: HIKAYE_PUAN.secilen });
    expect(s.dagilim[0]).toEqual({ anahtar: "c", sayi: 2 });
  });

  it("adı az geçenler öne çıkar", () => {
    const g = new Map([["a", 5], ["b", 0], ["c", 1], ["d", 0]]);
    const s = azGecenler(Rng.tohumdan("az"), ["a", "b", "c", "d"], g, 2, ["d"]);
    expect(s).toEqual(["b", "c"]);
  });
});

describe("olasılık", () => {
  it("20 kişilik otobüste trilyonları geçer ve oyuncu sayısıyla büyür", () => {
    const yirmi = olasilikSayisi(dizi, 8, 20);
    expect(yirmi).toBeGreaterThan(10n ** 12n);
    expect(olasilikSayisi(dizi, 8, 40)).toBeGreaterThan(yirmi);
    expect(olasilikSayisi(dizi, 12, 20)).toBeGreaterThan(yirmi);
  });

  it("okunur yazar", () => {
    expect(sayiOku(950n)).toBe("950");
    expect(sayiOku(3_200_000n)).toBe("3,2 milyon");
    expect(sayiOku(41n * 10n ** 12n)).toBe("41 trilyon");
  });
});

describe("ödüller", () => {
  it("her ödül farklı kişiye gider", () => {
    const a = { ...bosIstatistik("a"), gorunme: 5, dogru: 3, puan: 10 };
    const b = { ...bosIstatistik("b"), gorunme: 5, dogru: 3, puan: 5 };
    const o = odulleriHesapla("hikaye", [a, b]);
    expect(o.map((x) => x.oyuncuId)).toEqual(["a", "b"]);
  });
});

import { describe, expect, it } from "vitest";
import { icerikYukle } from "../src/node/yukleyici";
import {
  belirginEksenler,
  cevapSayisi,
  dilekEtkisi,
  dilekTuttu,
  eksenHesapla,
  gondermeSablonu,
  gondermeYerlestir,
  gozlem,
  koroSahnesi,
  rastgeleCevaplar,
  Rng,
  tipBul,
} from "../src";

const icerik = icerikYukle();
const k = icerik.kisilik;

describe("kişilik testi", () => {
  it("her tip kendi eksenlerine giden cevaplarla bulunur", () => {
    for (const t of k.tipler) {
      const p = eksenHesapla(k, {});
      for (const e of Object.keys(p) as (keyof typeof p)[]) p[e] += 3 * t.eksen[e];
      expect(tipBul(k, p).id).toBe(t.id);
    }
  });

  it("rastgele cevaplarda hiçbir tip baskın değil, hepsi çıkıyor", () => {
    const say = new Map<string, number>();
    for (let i = 0; i < 2000; i++) {
      const t = tipBul(k, eksenHesapla(k, rastgeleCevaplar(Rng.tohumdan(`t${i}`), k)));
      say.set(t.id, (say.get(t.id) ?? 0) + 1);
    }
    expect(say.size).toBe(k.tipler.length);
    expect(Math.max(...say.values())).toBeLessThan(2000 * 0.25);
  });

  it("cevap sayısı yalnız geçerli soruları sayar; belirgin eksenler etiket döner", () => {
    expect(cevapSayisi(k, { s01: 0, s02: 3, yok: 1, s03: 9 })).toBe(2);
    const p = eksenHesapla(k, {});
    p.sosyal += 4;
    expect(belirginEksenler(k, p)).toContain(k.eksenler.sosyal.arti);
  });

  it("gizli dilek son bayraklara göre tutar; seçeneğin dileğe etkisi", () => {
    const d = { bayrak: "termos-dokuldu", istek: "var" as const };
    expect(dilekTuttu(d, new Set(["termos-dokuldu"]))).toBe(true);
    expect(dilekTuttu({ ...d, istek: "yok" }, new Set())).toBe(true);
    expect(dilekEtkisi(d, ["termos-dokuldu"])).toBe("yarar");
    expect(dilekEtkisi(d, undefined, ["termos-dokuldu"])).toBe("ters");
    expect(dilekEtkisi(d, ["baska"])).toBeUndefined();
  });

  it("oyundaki davranış eksenlere küçük düzeltme verir", () => {
    const g = gozlem({ id: "a", puan: 0, cogunluk: 6, muhalif: 0, dogru: 0, bilinmedi: 0, kahraman: 2 } as never);
    expect(g.sosyal).toBeGreaterThan(0);
    expect(g.lider).toBeGreaterThan(0);
  });
});

describe("koronun göndermeleri", () => {
  it("söz sahibiyle, adı geçmeyen söz herkese, huy ve anı cümleye işlenir", () => {
    const rng = Rng.tohumdan("g");
    const soz = { tur: "soz" as const, metin: "Hadi kızılcık tınlatalım!", kisi: "Faruk" };
    const s = gondermeYerlestir(gondermeSablonu(rng, icerik.koro, soz)!, soz);
    expect(s).toContain("Faruk");
    expect(s).toContain("kızılcık tınlatalım");
    expect(s).not.toMatch(/\{m\}|\{a\}/);
    const huy = { tur: "huy" as const, metin: "Faruk, Ada'nın her mesajına emoji yapıştırır" };
    expect(gondermeYerlestir(gondermeSablonu(rng, icerik.koro, huy)!, huy)).toContain("emoji yapıştırır.");
    expect(gondermeSablonu(rng, icerik.koro, { tur: "lakap", metin: "Emoji Bakanı", kisi: "Faruk" })).toBeUndefined();
  });

  it("koro sahnesi bir kim kararıdır", () => {
    const s = koroSahnesi(Rng.tohumdan("k"), icerik.koro, { tur: "ani", metin: "Geçen yıl otobüs yanlış şehre gitti" }, 5);
    expect(s?.secim.tur).toBe("kim");
    expect(s?.resim).toBe("koro");
    expect(s!.anlatim.join(" ")).toContain("yanlış şehre");
  });
});

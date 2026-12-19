import { describe, expect, it } from "vitest";
import { agacTara } from "../src/agac";
import type { Dizi, Sahne } from "../src/icerik";
import { icerikYukle } from "../src/node/yukleyici";

const icerik = icerikYukle();

/** Küçük, elle kurulmuş bir dizi: her bölümde sahne, seçenekler bayrak açıyor. */
function sahne(id: string, bolum: Sahne["bolum"], ek: Partial<Sahne> = {}, secenekler: Record<string, unknown>[] = [{}, {}]): Sahne {
  return {
    id,
    bolum,
    yer: "Otobüs",
    resim: "otobus",
    anlatim: ["{k} bakıyor.", "{r} bakıyor."],
    secim: { tur: "grup", soru: "Ne olsun?", secenekler: secenekler.map((c, i) => ({ metin: `Seçenek ${i}`, sonuc: `{k} seçti ${i}.`, ...c })) },
    ...ek,
  } as Sahne;
}

function dizi(sahneler: Sahne[], sonlar: Dizi["sonlar"], bayraklar: string[]): Dizi {
  return { bayraklar: Object.fromEntries(bayraklar.map((b) => [b, b])), sahneler, sonlar } as Dizi;
}

const temel = () => [
  sahne("a1", "acilis", {}, [{ bayrak: ["mavi"] }, {}]),
  sahne("y1", "yol"),
  sahne("y2", "yol"),
  sahne("y3", "yol", { kosul: { var: ["mavi"] } }),
  sahne("d1", "doruk"),
];
const sonlar: Dizi["sonlar"] = [
  { id: "son-mavi", baslik: "Mavi", kosul: { var: ["mavi"] }, satirlar: ["{k} mavi.", "{r} mavi."] },
  { id: "son-duz", baslik: "Düz", satirlar: ["{k} düz.", "{r} düz."] },
];

describe("hikâye ağacı taraması", () => {
  it("gerçek içerikte sorun yok", () => {
    const r = agacTara(icerik.dizi, { enAz: 5, enCok: 6 }, icerik.kisilik);
    expect(r.hatalar).toEqual([]);
    expect(r.istatistik.durumlar[5]).toBeGreaterThan(0);
  });

  it("sağlam küçük dizide sorun bulmaz", () => {
    expect(agacTara(dizi(temel(), sonlar, ["mavi"]), { enAz: 5, enCok: 6 }).hatalar).toEqual([]);
  });

  it("koşulu hiç tutmayan sahneyi ve hiç açılmayan bayrağı bulur", () => {
    const s = temel();
    s.push(sahne("y4", "yol", { kosul: { var: ["kirmizi"] } }));
    const r = agacTara(dizi(s, sonlar, ["mavi", "kirmizi"]), { enAz: 5, enCok: 5 });
    expect(r.hatalar.some((h) => h.includes("sahne y4 hiçbir oyunda gelemiyor"))).toBe(true);
    expect(r.hatalar.some((h) => h.includes('"kirmizi" bayrağı'))).toBe(true);
  });

  it("devamı hiç oynanamayan seçeneği kırık geçiş sayar", () => {
    const s = temel();
    // Doruk sahnesi yol devamına gidiyor: doruktan sonra yol gelmez.
    s[4] = sahne("d1", "doruk", {}, [{ sonraki: "yd" }, {}]);
    s.push(sahne("yd", "yol", { devam: true }));
    const r = agacTara(dizi(s, sonlar, ["mavi"]), { enAz: 5, enCok: 5 });
    expect(r.hatalar.some((h) => h.includes("devamı yd hiçbir oyunda oynanamıyor"))).toBe(true);
  });

  it("doruk devamı bis sahnesi olarak oynanır", () => {
    const s = temel();
    s[4] = sahne("d1", "doruk", {}, [{ sonraki: "dd" }, {}]);
    s.push(sahne("dd", "doruk", { devam: true }));
    expect(agacTara(dizi(s, sonlar, ["mavi"]), { enAz: 5, enCok: 5 }).hatalar).toEqual([]);
  });

  it("hep daha öncelikli bir son geldiği için seçilemeyen sonu bulur", () => {
    const golge: Dizi["sonlar"] = [
      ...sonlar,
      { id: "son-golge", baslik: "Gölge", kosul: { yok: ["mavi"] }, satirlar: ["{k} gölge.", "{r} gölge."] },
    ];
    const r = agacTara(dizi(temel(), golge, ["mavi"]), { enAz: 5, enCok: 5 });
    expect(r.hatalar.some((h) => h.includes("son son-duz hiçbir oyunda seçilemiyor"))).toBe(true);
  });
});

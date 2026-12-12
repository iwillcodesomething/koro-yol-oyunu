import { describe, expect, it } from "vitest";
import {
  eksikleriDoldur,
  hamleKaydet,
  icerikDenetle,
  kosulSaglandiMi,
  oyunOlustur,
  oyunuSimuleEt,
  rastgeleHamle,
  sonrakiTur,
  turuCoz,
  type OyunDurumu,
} from "../src";
import { hamIcerikOku, icerikDizininiBul, icerikYukle } from "../src/node/yukleyici";

const icerik = icerikYukle(icerikDizininiBul());
const oyuncular = ["Ayşe", "Burak", "Gül", "Ufuk", "Nur", "İlker"].map((ad, i) => ({ id: `o${i}`, ad }));
const ayar = { tohum: "altin-tohum", turSayisi: 6 };

describe("içerik", () => {
  it("repodaki içerik şemaya ve şablon denetimine uyar", () => {
    const sonuc = icerikDenetle(hamIcerikOku(icerikDizininiBul()));
    expect(sonuc.hatalar).toEqual([]);
  });

  it("bozuk şablonu yakalar", () => {
    const ham = structuredClone(hamIcerikOku(icerikDizininiBul())) as { eylemler: { sablonlar: { basari: string[] } }[] };
    ham.eylemler[0]!.sablonlar.basari.push("{yapan} #olmayan_havuz# ile {biri.e} baktı.");
    const sonuc = icerikDenetle(ham);
    expect(sonuc.hatalar.some((h) => h.includes("olmayan_havuz"))).toBe(true);
    expect(sonuc.hatalar.some((h) => h.includes("{biri}"))).toBe(true);
  });
});

describe("oyun oluşturma", () => {
  const d = oyunOlustur(icerik, ayar, oyuncular);

  it("herkese farklı arketip, tuhaflık ve gizli hedef verir", () => {
    const k = d.oyuncular.map((o) => o.karakter);
    expect(new Set(k.map((x) => x.arketipId)).size).toBe(oyuncular.length);
    expect(new Set(k.map((x) => x.tuhaflikId)).size).toBe(oyuncular.length);
    expect(new Set(k.map((x) => x.hedefId)).size).toBe(oyuncular.length);
  });

  it("her oyuncuya 3 farklı kart dağıtır", () => {
    for (const o of oyuncular) {
      const el = d.eller[o.id]!;
      expect(el).toHaveLength(3);
      expect(new Set(el).size).toBe(3);
    }
  });

  it("1. turun sahnesiyle seçim fazında başlar", () => {
    expect(d.faz).toBe("secim");
    expect(d.tur).toBe(1);
    expect(d.hikaye.map((h) => h.tip)).toEqual(["giris", "sahne"]);
  });

  it("tur sayısını 4–10 arasına sıkıştırır", () => {
    expect(oyunOlustur(icerik, { tohum: "x", turSayisi: 2 }, oyuncular).turSayisi).toBe(4);
    expect(oyunOlustur(icerik, { tohum: "x", turSayisi: 99 }, oyuncular).turSayisi).toBe(10);
  });
});

describe("hamleler", () => {
  const d = oyunOlustur(icerik, ayar, oyuncular);
  const el = d.eller.o0!;

  it("geçerli hamleyi kaydeder", () => {
    const y = hamleKaydet(d, "o0", { kartId: el[0]!, hedefId: "o1" });
    expect(y.hamleler.o0).toEqual({ kartId: el[0], hedefId: "o1", otomatik: false });
    expect(d.hamleler.o0).toBeUndefined(); // girdi değişmedi
  });

  it("elde olmayan kartı, kendini hedeflemeyi ve bilinmeyen hedefi reddeder", () => {
    const yabanci = icerik.eylemler.map((e) => e.id).find((id) => !el.includes(id))!;
    expect(() => hamleKaydet(d, "o0", { kartId: yabanci, hedefId: "o1" })).toThrow(/elinde/);
    expect(() => hamleKaydet(d, "o0", { kartId: el[0]!, hedefId: "o0" })).toThrow(/Kendini/);
    expect(() => hamleKaydet(d, "o0", { kartId: el[0]!, hedefId: "yok" })).toThrow(/Hedef/);
    expect(() => hamleKaydet(d, "yok", { kartId: el[0]!, hedefId: "o1" })).toThrow();
  });

  it("rastgele hamle geçerli ve tohuma bağlı", () => {
    for (const o of oyuncular) {
      const h = rastgeleHamle(d, o.id);
      expect(d.eller[o.id]).toContain(h.kartId);
      expect(h.hedefId).not.toBe(o.id);
      expect(rastgeleHamle(d, o.id)).toEqual(h);
    }
  });

  it("çözülmemiş turda sonraki tura geçilemez", () => {
    expect(() => sonrakiTur(icerik, d)).toThrow();
  });
});

describe("tur çözümü", () => {
  const d = turuCoz(icerik, eksikleriDoldur(oyunOlustur(icerik, ayar, oyuncular)));

  it("hikâye fazına geçer ve bir bölüm yazar", () => {
    expect(d.faz).toBe("hikaye");
    expect(d.gecmis).toHaveLength(1);
    expect(d.hikaye.at(-1)?.tip).toBe("bolum");
  });

  it("bölüm oyuncu adları içerir ve en fazla 3 yuvadır", () => {
    const tur = d.gecmis[0]!;
    const metindeki = tur.hamleler.filter((h) => h.cumle);
    expect(metindeki.length + (tur.olayKimligi ? 1 : 0)).toBeLessThanOrEqual(3);
    expect(metindeki.length).toBeGreaterThanOrEqual(2);
    for (const h of metindeki) {
      const ad = oyuncular.find((o) => o.id === h.yapanId)!.ad;
      expect(h.cumle).toContain(ad);
    }
  });

  it("puan hiçbir zaman eksiye düşmez", () => {
    for (let i = 0; i < 100; i++) {
      const s = oyunuSimuleEt(icerik, { tohum: `eksi-${i}`, turSayisi: 10 }, oyuncular);
      for (const o of s.oyuncular) expect(o.puan).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("tam oyun", () => {
  it("aynı tohum ve oyuncular aynı oyunu üretir", () => {
    const a = oyunuSimuleEt(icerik, ayar, oyuncular);
    const b = oyunuSimuleEt(icerik, ayar, oyuncular);
    expect(a).toEqual(b);
  });

  it("farklı tohum farklı hikâye üretir", () => {
    const a = oyunuSimuleEt(icerik, ayar, oyuncular);
    const b = oyunuSimuleEt(icerik, { ...ayar, tohum: "baska" }, oyuncular);
    expect(a.hikaye).not.toEqual(b.hikaye);
  });

  it("biter, sıralama ve final yazar, sahneler oyun içinde tekrar etmez", () => {
    for (let i = 0; i < 50; i++) {
      const d = oyunuSimuleEt(icerik, { tohum: `tam-${i}`, turSayisi: 8 }, oyuncular);
      expect(d.faz).toBe("bitti");
      expect(d.sonuc?.siralama).toHaveLength(oyuncular.length);
      expect(d.hikaye.at(-1)?.tip).toBe("final");
      expect(new Set(d.imza.sahneler).size).toBe(d.imza.sahneler.length);
      const metin = d.hikaye.map((h) => h.metin).join(" ");
      expect(metin).not.toMatch(/[#{}]/);
      const puanlar = d.sonuc!.siralama.map((s) => s.puan);
      expect([...puanlar].sort((x, y) => y - x)).toEqual(puanlar);
    }
  });

  it("altın hikâye çıktısı (içerik ya da motor değişirse bilerek güncelleyin: vitest -u)", () => {
    const d = oyunuSimuleEt(icerik, ayar, oyuncular);
    expect({ hikaye: d.hikaye.map((h) => `[${h.tip} ${h.tur}] ${h.metin}`), sonuc: d.sonuc }).toMatchSnapshot();
  });
});

describe("gizli hedefler", () => {
  const taban = oyunuSimuleEt(icerik, ayar, oyuncular);
  const gecmisli = (hamleler: [string, string, string, "basari" | "ters"][]): OyunDurumu => ({
    ...taban,
    gecmis: [
      {
        ...taban.gecmis[0]!,
        hamleler: hamleler.map(([yapanId, hedefId, eylemId, sonuc]) => ({
          yapanId, hedefId, eylemId, sonuc, otomatik: false, puanYapan: 0, puanHedef: 0,
        })),
      },
    ],
  });

  it("eylemKullan, farkliEylem, ayniHedef, farkliHedef", () => {
    const d = gecmisli([
      ["o0", "o1", "iltifat", "basari"],
      ["o0", "o1", "iltifat", "ters"],
      ["o0", "o1", "sabotaj", "basari"],
      ["o0", "o2", "hediye", "basari"],
    ]);
    expect(kosulSaglandiMi({ tur: "eylemKullan", eylem: "iltifat", adet: 2 }, "o0", d)).toBe(true);
    expect(kosulSaglandiMi({ tur: "eylemKullan", eylem: "sabotaj", adet: 2 }, "o0", d)).toBe(false);
    expect(kosulSaglandiMi({ tur: "farkliEylem", adet: 3 }, "o0", d)).toBe(true);
    expect(kosulSaglandiMi({ tur: "ayniHedef", adet: 3 }, "o0", d)).toBe(true);
    expect(kosulSaglandiMi({ tur: "farkliHedef", adet: 3 }, "o0", d)).toBe(false);
    expect(kosulSaglandiMi({ tur: "basariliHamle", adet: 3 }, "o0", d)).toBe(true);
    expect(kosulSaglandiMi({ tur: "tersHamle", adet: 2 }, "o0", d)).toBe(false);
  });

  it("hedefOl ve azHedefOl", () => {
    const d = gecmisli([
      ["o0", "o1", "iltifat", "basari"],
      ["o2", "o1", "iltifat", "basari"],
      ["o3", "o1", "iltifat", "basari"],
    ]);
    expect(kosulSaglandiMi({ tur: "hedefOl", adet: 3 }, "o1", d)).toBe(true);
    expect(kosulSaglandiMi({ tur: "azHedefOl", enFazla: 2 }, "o1", d)).toBe(false);
    expect(kosulSaglandiMi({ tur: "azHedefOl", enFazla: 0 }, "o4", d)).toBe(true);
  });

  it("tamamlanan hedef bonusu sıralamaya eklenir", () => {
    for (const s of taban.sonuc!.siralama) {
      expect(s.hedefBonusu).toBe(s.hedefTamam ? 5 : 0);
      expect(taban.oyuncular.find((o) => o.id === s.id)!.puan).toBe(s.puan);
    }
  });
});

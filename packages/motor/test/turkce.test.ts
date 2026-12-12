import { describe, expect, it } from "vitest";
import { buyukBaslat, ekle } from "../src/turkce";

describe("Türkçe ekler (özel ad)", () => {
  const tablo: [string, Parameters<typeof ekle>[1], string][] = [
    ["Ayşe", "e", "Ayşe'ye"],
    ["Burak", "e", "Burak'a"],
    ["Gül", "e", "Gül'e"],
    ["Ufuk", "den", "Ufuk'tan"],
    ["Nur", "de", "Nur'da"],
    ["İlker", "i", "İlker'i"],
    ["Ali", "i", "Ali'yi"],
    ["Öykü", "i", "Öykü'yü"],
    ["Umut", "i", "Umut'u"],
    ["Ayşe", "in", "Ayşe'nin"],
    ["Mehmet", "in", "Mehmet'in"],
    ["Okan", "in", "Okan'ın"],
    ["Doruk", "in", "Doruk'un"],
    ["Okan", "le", "Okan'la"],
    ["Selin", "le", "Selin'le"],
    ["Derya", "le", "Derya'yla"],
    ["Serap", "de", "Serap'ta"],
    ["Bot Bülent", "e", "Bot Bülent'e"],
    ["ZEYNEP", "e", "ZEYNEP'e"],
    ["Selin 2", "e", "Selin 2'ye"],
  ];
  it.each(tablo)("%s + %s → %s", (ad, ek, beklenen) => {
    expect(ekle(ad, ek, true)).toBe(beklenen);
  });

  it("cins adlarda kesme işareti yok", () => {
    expect(ekle("otobüs", "de")).toBe("otobüste");
    expect(ekle("termos", "le")).toBe("termosla");
  });

  it("buyukBaslat Türkçe i/İ'yi doğru yapar", () => {
    expect(buyukBaslat("ilker geldi")).toBe("İlker geldi");
    expect(buyukBaslat("ışık")).toBe("Işık");
  });
});

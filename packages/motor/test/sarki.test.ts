import { describe, expect, it } from "vitest";
import { hakemKarari, sarkiElTurleri, sonrakiSira } from "../src/sarki";

describe("Şarkı Savaşı", () => {
  it("el türleri: kelime ve mırıldan sırayla, son el kelime", () => {
    expect(sarkiElTurleri(5)).toEqual(["kelime", "mirildan", "kelime", "mirildan", "kelime"]);
    expect(sarkiElTurleri(3)).toEqual(["kelime", "mirildan", "kelime"]);
    expect(sarkiElTurleri(4)).toEqual(["kelime", "mirildan", "kelime", "kelime"]);
  });
  it("hakem: eşitlik ve sessizlik geçer", () => {
    expect(hakemKarari(0, 0)).toBe(true);
    expect(hakemKarari(2, 2)).toBe(true);
    expect(hakemKarari(1, 2)).toBe(false);
  });
  it("sıra ayaktaki bir sonraki takıma geçer", () => {
    expect(sonrakiSira([0, 1, 2], 0, 3)).toBe(1);
    expect(sonrakiSira([0, 2], 0, 3)).toBe(2);
    expect(sonrakiSira([0, 2], 2, 3)).toBe(0);
    expect(sonrakiSira([1], 1, 3)).toBe(1);
    expect(sonrakiSira([], 1, 3)).toBeUndefined();
  });
});

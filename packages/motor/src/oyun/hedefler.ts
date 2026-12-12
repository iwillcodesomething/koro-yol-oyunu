import type { Kosul } from "../icerik/sema";
import type { OyunDurumu } from "./tipler";

export const HEDEF_BONUSU = 5;

/** Bir oyuncunun gizli hedefini tamamlayıp tamamlamadığını oyun geçmişinden hesaplar. */
export function kosulSaglandiMi(kosul: Kosul, oyuncuId: string, durum: OyunDurumu): boolean {
  const tumHamleler = durum.gecmis.flatMap((t) => t.hamleler);
  const benim = tumHamleler.filter((h) => h.yapanId === oyuncuId);
  const banaGelen = tumHamleler.filter((h) => h.hedefId === oyuncuId);

  switch (kosul.tur) {
    case "eylemKullan":
      return benim.filter((h) => h.eylemId === kosul.eylem).length >= kosul.adet;
    case "farkliEylem":
      return new Set(benim.map((h) => h.eylemId)).size >= kosul.adet;
    case "hedefOl":
      return banaGelen.length >= kosul.adet;
    case "azHedefOl":
      return banaGelen.length <= kosul.enFazla;
    case "farkliHedef":
      return new Set(benim.map((h) => h.hedefId)).size >= kosul.adet;
    case "ayniHedef": {
      const sayac = new Map<string, number>();
      for (const h of benim) sayac.set(h.hedefId, (sayac.get(h.hedefId) ?? 0) + 1);
      return Math.max(0, ...sayac.values()) >= kosul.adet;
    }
    case "basariliHamle":
      return benim.filter((h) => h.sonuc === "basari").length >= kosul.adet;
    case "tersHamle":
      return benim.filter((h) => h.sonuc === "ters").length >= kosul.adet;
    case "puanEsigi": {
      const o = durum.oyuncular.find((x) => x.id === oyuncuId);
      return (o?.puan ?? 0) >= kosul.puan;
    }
  }
}
